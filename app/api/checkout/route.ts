import { NextResponse, type NextRequest } from "next/server";
import { getSession } from "@/lib/session";
import { db } from "@/lib/supabase";
import { DODO_CONFIGURED, dodo } from "@/lib/dodo";
import { getCurrentTier } from "@/lib/stats";

const appUrl = () => (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

/**
 * POST from the join step: returns { url } to go to next.
 * While spots are free the member gets access here and goes straight to /swipe.
 * After that it is a Dodo hosted checkout for the one-time product: the member must have agreed to the
 * withdrawal waiver (sent as { waiver: true }, stored with a timestamp), and the webhook sets members.paid
 * once the payment succeeds.
 */
export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return fail("Please sign in again.", 401);

  const { data: me } = await db()
    .from("members")
    .select("id, email, paid, status, niches, withdrawal_waiver_at")
    .eq("id", session.memberId)
    .maybeSingle();
  if (!me) return fail("Please sign in again.", 401);
  if (me.status === "banned" || me.status === "paused") return fail(`Your account is ${me.status}.`, 403);
  if (me.paid) return NextResponse.json({ url: `${appUrl()}/home` });
  if (!me.niches?.length) return fail("Finish onboarding first", 400);

  // Free while fewer than 56 members are in: no checkout, access right away.
  const tier = await getCurrentTier();
  if (tier.isFree) {
    const now = new Date().toISOString();
    const { error } = await db()
      .from("members")
      .update({ paid: true, paid_at: now, plan: "founding", status: "active" })
      .eq("id", me.id)
      .neq("status", "banned");
    if (error) {
      console.error("[checkout] free spot", error);
      return fail("Could not join. Try again.", 500);
    }
    return NextResponse.json({ url: `${appUrl()}/swipe` });
  }

  const body = (await req.json().catch(() => null)) as { waiver?: unknown } | null;
  if (body?.waiver === true) {
    const { error } = await db()
      .from("members")
      .update({ withdrawal_waiver_at: new Date().toISOString() })
      .eq("id", me.id);
    if (error) {
      console.error("[checkout] waiver", error);
      return fail("Checkout failed. Try again.", 500);
    }
  } else if (!me.withdrawal_waiver_at) {
    return fail("Please accept the checkout terms", 400);
  }

  if (!DODO_CONFIGURED) return fail("Checkout is not set up yet. Please try again later.", 503);

  try {
    const checkout = await dodo().checkoutSessions.create({
      product_cart: [{ product_id: tier.productId!, quantity: 1 }],
      customer: me.email ? { email: me.email } : null,
      metadata: { member_id: me.id },
      return_url: `${appUrl()}/swipe?paid=1`,
    });
    if (!checkout.checkout_url) throw new Error("Dodo returned no checkout_url");
    return NextResponse.json({ url: checkout.checkout_url });
  } catch (e) {
    console.error("[checkout]", e);
    return fail("Checkout failed. Try again.", 500);
  }
}
