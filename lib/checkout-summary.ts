// NED SPEND — checkout order-summary math (pure functions, no network,
// no DB, no payment provider).
//
// The summary a shopper sees on /checkout is built from the smart-pricing
// rules in lib/smart-pricing.ts:
//   * subtotal — the cart lines at their listed retail prices
//     (cartSubtotalCents, already rounded per line in integer cents).
//   * shipping — a flat estimate until a carrier quote lands; $0 when
//     the cart is empty, $5.99 otherwise. NEVER presented as a live
//     carrier quote.
//   * payment fee — the 2.9% Stripe-style processing fee the price
//     already accounts for, shown as an estimate so the shopper sees
//     what the store pays, not charged on top of the total.
//   * expected refunds — the 2% refund reserve from smart pricing,
//     shown for transparency, not charged.
//   * total — subtotal + shipping. Tax is $0 until a tax provider is
//     connected; the page says so instead of inventing a tax figure.
//
// Nothing here charges anything. Checkout is disabled until Stripe is
// connected (see app/checkout/page.tsx): this summary is a quote only.

import {
  cartSubtotalCents,
  DEFAULT_PAYMENT_FEE_RATE,
  DEFAULT_REFUND_RATE,
} from "./smart-pricing";

export interface CheckoutLine {
  priceCents: number;
  quantity: number;
}

export interface CheckoutSummary {
  subtotalCents: number;
  shippingCents: number;
  taxCents: number;
  totalCents: number;
  /** Estimated payment-processing fee on the total (store cost, not charged to the shopper). */
  paymentFeeEstimateCents: number;
  /** Expected refund reserve on the total (store cost, not charged). */
  expectedRefundEstimateCents: number;
  /** Margin left after the store's costs — informational, never shown as a charge. */
  lineCount: number;
  itemCount: number;
  isEmpty: boolean;
}

export const FLAT_SHIPPING_CENTS = 599;
export const TAX_CENTS_UNTIL_PROVIDER = 0;

export function buildCheckoutSummary(lines: CheckoutLine[]): CheckoutSummary {
  const subtotalCents = cartSubtotalCents(lines);
  const itemCount = lines.reduce(
    (sum, line) => sum + Math.max(0, line.quantity),
    0,
  );
  const shippingCents = subtotalCents > 0 ? FLAT_SHIPPING_CENTS : 0;
  const taxCents = TAX_CENTS_UNTIL_PROVIDER;
  const totalCents = subtotalCents + shippingCents + taxCents;
  return {
    subtotalCents,
    shippingCents,
    taxCents,
    totalCents,
    paymentFeeEstimateCents: Math.round(totalCents * DEFAULT_PAYMENT_FEE_RATE),
    expectedRefundEstimateCents: Math.round(totalCents * DEFAULT_REFUND_RATE),
    lineCount: lines.length,
    itemCount,
    isEmpty: subtotalCents <= 0 || itemCount === 0,
  };
}

/** Format integer cents as $X.XX. */
export function formatCents(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}
