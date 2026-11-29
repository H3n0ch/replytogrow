import type { UnwrapWebhookEvent } from "dodopayments/resources/webhooks/webhooks";
import { dodo } from "@/lib/dodo";
import { db } from "@/lib/supabase";

/**
 * Dodo Payments webhook. In the Dodo dashboard (Developer → Webhooks) add
 * <site>/api/dodo/webhook with the events `payment.succeeded` and `refund.succeeded`,
 * and put the endpoint's signing key in DODO_PAYMENTS_WEBHOOK_KEY.
 * This is the only place that sets members.paid for a paying member.
 * Each payment is recorded once (payments.payment_id is unique), so retries are no-ops.
 */
export async function POST(request: Request) {
  if (!process.env.DODO_PAYMENTS_WEBHOOK_KEY) return new Response("Webhook not configured", { status: 400 });

  const body = await request.text();
  let event: UnwrapWebhookEvent;
  try {
    event = dodo().webhooks.unwrap(body, {
      headers: {
        "webhook-id": request.headers.get("webhook-id") ?? "",
        "webhook-timestamp": request.headers.get("webhook-timestamp") ?? "",
        "webhook-signature": request.headers.get("webhook-signature") ?? "",
      },
    });
  } catch {
    return new Response("Bad signature", { status: 401 });
  }

  // TODO: remove after confirming the payload shape with one test payment.
  // Checkout sends metadata { member_id }; it should come back as data.metadata.member_id.
  console.log("[dodo webhook]", event.type, JSON.stringify((event.data as { metadata?: unknown })?.metadata ?? null));

  if (event.type === "refund.succeeded") {
    const refund = event.data;
    if (refund.is_partial) return new Response("partial refund ignored");
    const { data: payment } = await db()
      .from("payments")
      .update({ refunded_at: new Date().toISOString() })
      .eq("payment_id", refund.payment_id)
      .is("refunded_at", null)
      .select("member_id")
      .maybeSingle();
    if (payment?.member_id) {
      await db()
        .from("members")
        .update({ paid: false, status: "paused" })
        .eq("id", payment.member_id)
        .eq("plan", "lifetime");
    }
    return new Response("ok");
  }

  if (event.type !== "payment.succeeded") return new Response("ignored");
  const payment = event.data;
  const memberId = payment.metadata?.member_id;
  if (typeof memberId !== "string" || !memberId) {
    console.error("[dodo webhook] payment.succeeded without metadata.member_id", payment.payment_id);
    return new Response("no member");
  }

  const { error } = await db().from("payments").insert({
    provider: "dodo",
    payment_id: payment.payment_id,
    member_id: memberId,
    email: payment.customer?.email ?? null,
    amount: payment.total_amount,
    currency: payment.currency,
  });
  if (error?.code === "23505") return new Response("already processed");
  if (error) return new Response("db error", { status: 500 });

  const { error: updateError } = await db()
    .from("members")
    .update({
      paid: true,
      paid_at: new Date().toISOString(),
      plan: "lifetime",
      status: "active",
      dodo_customer_id: payment.customer?.customer_id ?? null,
    })
    .eq("id", memberId)
    .neq("status", "banned");
  if (updateError) {
    console.error("[dodo webhook] failed to mark paid", memberId, updateError);
    // Let Dodo retry: remove the record so the retry is not treated as a duplicate.
    await db().from("payments").delete().eq("payment_id", payment.payment_id);
    return new Response("db error", { status: 500 });
  }
  return new Response("ok");
}
