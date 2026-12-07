// NED SPEND — smart pricing helper (pure functions, no network, no DB).
//
// Spec (user plan, 2026-12-07): the selling price must cover supplier
// cost + shipping/fulfillment, payment processing fees, expected
// refunds/returns, and a minimum acceptable profit. Competitor prices
// are considered only where reliable. Prices auto-adjust when supplier
// costs change, and NEVER go below the minimum profit floor.
//
// Math: fees and refunds are a share of the selling price, so the price
// must satisfy:
//   price * (1 - feeRate - refundRate) >= cost + shipping + minProfit
// i.e.
//   price >= (cost + shipping + minProfit) / (1 - feeRate - refundRate)
// The floor price is cost + shipping + minProfit (the price at zero
// fees). The computed price is rounded UP to the next .99 so the shop
// never silently eats a cent of the floor.
//
// All money is integer cents. Rates are fractions (0.029 = 2.9%).

export interface PricingInputs {
  /** Supplier cost for one unit, in cents. */
  costCents: number;
  /** Shipping / fulfilment for one unit, in cents. */
  shippingCents: number;
  /** Payment processing fee as a fraction of the selling price. Default 0.029 (Stripe-style 2.9%). */
  paymentFeeRate?: number;
  /** Expected refunds / returns as a fraction of the selling price. Default 0.02 (2%). */
  expectedRefundRate?: number;
  /** Minimum acceptable profit per unit, in cents. Default 500 ($5). */
  minProfitCents?: number;
  /** Competitor price in cents, when a reliable one exists. Only used to cap the price — never below the floor. */
  competitorPriceCents?: number | null;
}

export interface PricingResult {
  /** Recommended retail price, in cents. */
  priceCents: number;
  /** The absolute floor: cost + shipping + min profit. Never price below this. */
  floorPriceCents: number;
  /** Total variable cost before fees: cost + shipping. */
  totalCostCents: number;
  /** Payment fee at the recommended price, in cents. */
  paymentFeeCents: number;
  /** Expected refund cost at the recommended price, in cents. */
  expectedRefundCents: number;
  /** Profit left at the recommended price after cost, shipping, fees and refunds, in cents. */
  profitCents: number;
  /** Profit as a share of the selling price, in percent. */
  marginPercent: number;
  /** True when the competitor price capped the recommendation. */
  cappedByCompetitor: boolean;
  /** Plain-language explanation of the result. */
  explanation: string;
}

export const DEFAULT_PAYMENT_FEE_RATE = 0.029;
export const DEFAULT_REFUND_RATE = 0.02;
export const DEFAULT_MIN_PROFIT_CENTS = 500;

/** Round a cent amount up to the next .99 price (e.g. 5258 -> 5299). */
export function roundUpTo99(cents: number): number {
  if (cents <= 0) return 99;
  const dollars = Math.ceil(cents / 100);
  const candidate = dollars * 100 - 1;
  return candidate >= cents ? candidate : candidate + 100;
}

export function computeRetailPrice(inputs: PricingInputs): PricingResult {
  const cost = Math.max(0, Math.round(inputs.costCents));
  const shipping = Math.max(0, Math.round(inputs.shippingCents));
  const feeRate = inputs.paymentFeeRate ?? DEFAULT_PAYMENT_FEE_RATE;
  const refundRate = inputs.expectedRefundRate ?? DEFAULT_REFUND_RATE;
  const minProfit = Math.max(0, Math.round(inputs.minProfitCents ?? DEFAULT_MIN_PROFIT_CENTS));

  const totalCost = cost + shipping;
  const floor = totalCost + minProfit;
  const keptRate = 1 - feeRate - refundRate;
  if (keptRate <= 0) {
    throw new Error(
      `payment fee (${(feeRate * 100).toFixed(1)}%) + refund rate (${(refundRate * 100).toFixed(1)}%) must be below 100% of the price`,
    );
  }
  const rawPrice = Math.ceil(floor / keptRate);
  let price = roundUpTo99(rawPrice);
  let cappedByCompetitor = false;
  if (inputs.competitorPriceCents != null && inputs.competitorPriceCents > 0) {
    const competitor = Math.round(inputs.competitorPriceCents);
    if (competitor >= floor && competitor < price) {
      price = competitor;
      cappedByCompetitor = true;
    }
    // If the competitor price is below the floor, it is ignored — the
    // floor always wins, and the product should be re-sourced instead.
  }

  const paymentFee = Math.round(price * feeRate);
  const expectedRefund = Math.round(price * refundRate);
  const profit = price - totalCost - paymentFee - expectedRefund;
  const margin = price > 0 ? (profit / price) * 100 : 0;

  return {
    priceCents: price,
    floorPriceCents: floor,
    totalCostCents: totalCost,
    paymentFeeCents: paymentFee,
    expectedRefundCents: expectedRefund,
    profitCents: profit,
    marginPercent: margin,
    cappedByCompetitor,
    explanation: cappedByCompetitor
      ? `Priced at the competitor price $${(price / 100).toFixed(2)} (floor $${(floor / 100).toFixed(2)}), profit $${(profit / 100).toFixed(2)} after fees and refunds.`
      : `Cost $${(cost / 100).toFixed(2)} + shipping $${(shipping / 100).toFixed(2)} + min profit $${(minProfit / 100).toFixed(2)} = floor $${(floor / 100).toFixed(2)}; price $${(price / 100).toFixed(2)} leaves $${(profit / 100).toFixed(2)} profit after fees and refunds.`,
  };
}

/**
 * Re-price a product when a supplier cost changes. Returns the new
 * recommended price, or the old price when it still covers the new
 * cost (prices only move when they have to, and never below the floor).
 */
export function adjustPriceOnCostChange(
  currentPriceCents: number,
  inputs: PricingInputs,
): { priceCents: number; changed: boolean; reason: string } {
  const next = computeRetailPrice(inputs);
  if (currentPriceCents >= next.priceCents && currentPriceCents >= next.floorPriceCents) {
    return {
      priceCents: currentPriceCents,
      changed: false,
      reason: `Current price $${(currentPriceCents / 100).toFixed(2)} still covers the new cost (floor $${(next.floorPriceCents / 100).toFixed(2)}).`,
    };
  }
  return {
    priceCents: next.priceCents,
    changed: true,
    reason: `Cost changed — new recommended price $${(next.priceCents / 100).toFixed(2)} (floor $${(next.floorPriceCents / 100).toFixed(2)}). ${next.explanation}`,
  };
}

/** Cart math: subtotal of a cart, in cents. Items are { priceCents, quantity }. */
export function cartSubtotalCents(
  items: { priceCents: number; quantity: number }[],
): number {
  return items.reduce(
    (sum, item) => sum + Math.max(0, Math.round(item.priceCents)) * Math.max(0, item.quantity),
    0,
  );
}
