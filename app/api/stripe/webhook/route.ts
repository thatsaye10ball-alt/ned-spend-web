// POST /api/stripe/webhook — Stripe webhook (test mode only).
// Raw-body signature verify, live events refused, event id claimed
// once. Paid Checkout Sessions create the order exactly once
// (lib/stripe-order-server.ts, migration 0011 + service role);
// refund/failed/expired events reconcile against it. No supplier
// order, no auto-buy, no automatic refund anywhere here.
import { NextResponse } from "next/server";
import { stripeConfigStatus } from "../../../../lib/stripe-checkout";
import { getStripe, claimWebhookEvent, finishWebhookEvent } from "../../../../lib/stripe-server";
import { classifyStripeWebhookEvent, checkoutSessionPaymentConfirmed } from "../../../../lib/stripe-webhook";
import { createOrderFromCheckoutSession, reconcileStripeSideEvent, orderCreationConfigured } from "../../../../lib/stripe-order-server";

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

  const action = classifyStripeWebhookEvent(event.type);
  const obj = event.data.object as { id?: string; payment_status?: string };
  const paymentConfirmed = checkoutSessionPaymentConfirmed({ type: event.type, paymentStatus: obj.payment_status });
  const isPaidSession = paymentConfirmed &&
    (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded");
  // Never ack a paid order we cannot durably record: 503 = Stripe retries.
  if ((isPaidSession || action === "record_refund") && !orderCreationConfigured()) {
    return NextResponse.json(
      { error: "Order recording unavailable (service role/migration 0011); retry." }, { status: 503 });
  }
  const claim = await claimWebhookEvent(event.id, event.type);
  if (claim === "duplicate") return NextResponse.json({ received: true, duplicate: true });
  if (claim === "unavailable") {
    return NextResponse.json({ error: "Webhook idempotency store unavailable; retry." }, { status: 503 });
  }
  try {
    let order: { orderId: string; duplicate: boolean; reconciled: boolean } | null = null;
    let matched: boolean | null = null;
    if (isPaidSession) {
      order = await createOrderFromCheckoutSession(event.data.object as never, event.id);
    } else if (action !== "ignore_unhandled" && orderCreationConfigured()) {
      matched = (await reconcileStripeSideEvent(event as never)).matched;
    }
    console.log("[NED SPEND] Stripe test webhook:", event.type, event.id, action,
      paymentConfirmed ? "payment_confirmed" : "payment_not_confirmed",
      order ? `order:${order.duplicate ? "duplicate" : "created"} reconciled:${order.reconciled}` : "",
      matched === null ? "" : `matched:${matched}`);
    await finishWebhookEvent(event.id, true);
    return NextResponse.json({ received: true, duplicate: false, type: event.type, action, paymentConfirmed, order, matched });
  } catch (e) {
    await finishWebhookEvent(event.id, false);
    console.error("[NED SPEND] Stripe webhook handling failed:", e instanceof Error ? e.message : "unknown");
    return NextResponse.json({ error: "Webhook handling failed; retry." }, { status: 500 });
  }
}
