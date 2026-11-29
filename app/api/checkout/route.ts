import { NextResponse, type NextRequest } from "next/server";
import { getSession } from "@/lib/session";
import { db } from "@/lib/supabase";
import { DODO_CONFIGURED, dodo } from "@/lib/dodo";
import { getCurrentTier } from "@/lib/stats";

const appUrl = () => (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");

/**
 * POST from the onboarding seat step: a Dodo hosted checkout for the one-time lifetime product.
 * The webhook activates the member once the payment succeeds.
 */
export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.redirect(new URL("/", req.url), 303);

  const { data: me } = await db().from("members").select("id, email, plan, status").eq("id", session.memberId).maybeSingle();
  if (!me) return NextResponse.redirect(new URL("/", req.url), 303);
  if (me.plan || me.status === "active") return NextResponse.redirect(new URL("/discover", req.url), 303);

  if (!DODO_CONFIGURED) return NextResponse.redirect(new URL("/onboarding?pay=unavailable", req.url), 303);

  // Price of the current tier; whoever opened checkout before a tier filled still pays that price.
  const tier = await getCurrentTier();

  try {
    const checkout = await dodo().checkoutSessions.create({
      product_cart: [{ product_id: tier.productId!, quantity: 1 }],
      customer: me.email ? { email: me.email } : null,
      metadata: { member_id: me.id },
      return_url: `${appUrl()}/onboarding?paid=1`,
    });
    if (!checkout.checkout_url) throw new Error("Dodo returned no checkout_url");
    return NextResponse.redirect(checkout.checkout_url, 303);
  } catch (e) {
    console.error("[checkout]", e);
    return NextResponse.redirect(new URL("/onboarding?pay=error", req.url), 303);
  }
}
