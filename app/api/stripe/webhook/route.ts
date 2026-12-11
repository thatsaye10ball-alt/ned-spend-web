// POST /api/stripe/webhook — Stripe webhook (test mode only).
// Verifies the Stripe-Signature against STRIPE_WEBHOOK_SECRET using the
// RAW body, then claims the event id once (idempotency) before any
// handling. Duplicate deliveries return 200 {duplicate:true} and do
// nothing twice. Handling today = record/log only: no order creation,
// no supplier purchasing, no refund — those unlock after test-order
// reconciliation is proven and the owner enables them.
import { NextResponse } from "next/server";
import { stripeConfigStatus } from "../../../../lib/stripe-checkout";
import { getStripe, claimWebhookEvent, finishWebhookEvent } from "../../../../lib/stripe-server";
import { classifyStripeWebhookEvent, checkoutSessionPaymentConfirmed } from "../../../../lib/stripe-webhook";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const stripe = getStripe();
  if (!stripeConfigStatus(process.env).enabled || !stripe) {
    return NextResponse.json({ error: "Webhook disabled: Stripe test mode not configured." }, { status: 503 });
  }
  const signature = req.headers.get("stripe-signature");
  if (!signature) return NextResponse.json({ error: "Missing Stripe-Signature." }, { status: 400 });
  const rawBody = await req.text();
  let event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, process.env.STRIPE_WEBHOOK_SECRET as string);
  } catch {
    return NextResponse.json({ error: "Signature verification failed." }, { status: 400 });
  }
  if (event.livemode) return NextResponse.json({ error: "Live-mode event refused in test build." }, { status: 400 });

  const claim = await claimWebhookEvent(event.id, event.type);
  if (claim === "duplicate") return NextResponse.json({ received: true, duplicate: true });
  if (claim === "unavailable") {
    return NextResponse.json({ error: "Webhook idempotency store unavailable; retry." }, { status: 503 });
  }
  try {
    const action = classifyStripeWebhookEvent(event.type);
    const obj = event.data.object as { id?: string; amount_total?: number; payment_status?: string };
    const paymentConfirmed = checkoutSessionPaymentConfirmed({
      type: event.type, paymentStatus: obj.payment_status,
    });
    // Minimal log: ids/type/action only, never card or personal data.
    // Record/reconcile only — no supplier order, no automatic refund.
    console.log("[NED SPEND] Stripe test webhook:", event.type, event.id, action,
      paymentConfirmed ? "payment_confirmed" : "payment_not_confirmed");
    await finishWebhookEvent(event.id, true);
    return NextResponse.json({ received: true, duplicate: false, type: event.type, action, paymentConfirmed });
  } catch (e) {
    await finishWebhookEvent(event.id, false);
    console.error("[NED SPEND] Stripe webhook handling failed:", e instanceof Error ? e.message : "unknown");
    return NextResponse.json({ error: "Webhook handling failed; retry." }, { status: 500 });
  }
}
