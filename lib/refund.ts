// NED SPEND — refund decision rules (pure, test-mode first).
// A refund is never automatic: an admin must approve a reviewed return,
// payment must be verified/captured, and the amount can never exceed
// captured minus already-refunded. Live refunds stay refused in this
// build alongside live checkout.

export interface RefundRequest {
  paymentIntentId: string;
  amountCents: number;
  capturedCents: number;
  alreadyRefundedCents: number;
  adminApproved: boolean;
  paymentVerified: boolean;
  reason?: string;
}

export interface RefundDecision {
  allowed: boolean;
  errors: string[];
  idempotencyKey: string | null;
}

export function decideTestRefund(input: RefundRequest): RefundDecision {
  const errors: string[] = [];
  if (!/^pi_[A-Za-z0-9_]+$/.test(input.paymentIntentId)) errors.push("Valid Stripe payment intent id required.");
  if (!input.adminApproved) errors.push("Admin approval required — refunds are never automatic.");
  if (!input.paymentVerified) errors.push("Payment is not verified/captured.");
  if (!Number.isInteger(input.amountCents) || input.amountCents <= 0) errors.push("Refund amount must be positive whole cents.");
  if (!Number.isInteger(input.capturedCents) || input.capturedCents <= 0) errors.push("Captured amount must be positive whole cents.");
  if (!Number.isInteger(input.alreadyRefundedCents) || input.alreadyRefundedCents < 0) errors.push("Already-refunded amount is invalid.");
  const remaining = input.capturedCents - input.alreadyRefundedCents;
  if (remaining <= 0) errors.push("Nothing remains refundable on this payment.");
  else if (input.amountCents > remaining) errors.push(`Refund exceeds remaining refundable amount (${remaining} cents).`);
  return {
    allowed: errors.length === 0,
    errors,
    idempotencyKey: errors.length === 0
      ? `ned-refund-test-${input.paymentIntentId}-${input.alreadyRefundedCents}-${input.amountCents}`
      : null,
  };
}
