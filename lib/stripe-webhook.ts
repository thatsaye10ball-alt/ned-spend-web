// NED SPEND — Stripe webhook event classification (pure).
// Handling today is record/reconcile only. No event creates a supplier
// order or refund automatically; those need verified order records and
// owner/admin approval after test reconciliation.

export type WebhookAction =
  | "record_payment_confirmed"
  | "record_payment_failed"
  | "record_session_expired"
  | "record_refund"
  | "ignore_unhandled";

export function classifyStripeWebhookEvent(type: string): WebhookAction {
  switch (type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
    case "payment_intent.succeeded":
      return "record_payment_confirmed";
    case "checkout.session.async_payment_failed":
    case "payment_intent.payment_failed":
      return "record_payment_failed";
    case "checkout.session.expired":
      return "record_session_expired";
    case "charge.refunded":
    case "refund.created":
    case "refund.updated":
      return "record_refund";
    default:
      return "ignore_unhandled";
  }
}

/** A completed Checkout Session is not proof of payment for async methods. */
export function checkoutSessionPaymentConfirmed(input: {
  type: string;
  paymentStatus?: unknown;
}): boolean {
  if (input.type === "checkout.session.async_payment_succeeded") return true;
  if (input.type !== "checkout.session.completed") return false;
  return input.paymentStatus === "paid" || input.paymentStatus === "no_payment_required";
}
