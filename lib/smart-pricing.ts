// NED SPEND — smart pricing helper (pure functions, no network, no DB).
//
// Spec (user plan, 2026-12-07; margin rule 2026-12-11): the selling
// price must cover supplier cost + shipping/fulfillment, payment
// processing fees, expected refunds/returns, a minimum acceptable
// profit, AND a minimum margin of 35% of the selling price after
// shipping/fees (50% when possible — a target, not the floor).
// Lower-price Temu-style deals: wholesale ~$10–$35, retail $30–$100.
// Competitor prices are considered only where reliable. Prices
// auto-adjust when supplier costs change, and NEVER go below either
// floor.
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
  /** Ad allocation as a fraction of the selling price (blueprint
      pricing engine). Default 0.05 (5%). Margin is contribution
      margin: after landed cost, shipping, fees, returns and ads. */
  adAllocationRate?: number;
  /** Minimum acceptable profit per unit, in cents. Default 500 ($5). */
  minProfitCents?: number;
  /** Minimum margin: profit after cost/shipping/fees/refunds as a
      percent of the selling price. Default 35 (user floor). */
  minMarginPercent?: number;
  /** Competitor price in cents, when a reliable one exists. Only used to cap the price — never below the floor. */
  competitorPriceCents?: number | null;
}

export interface PricingResult {
  /** Recommended retail price, in cents. */
  priceCents: number;
  /** The absolute floor: cost + shipping + min profit. Never price below this. */
  floorPriceCents: number;
  /** Lowest price that still clears the margin floor after fees/refunds. */
  marginFloorPriceCents: number;
  /** Total variable cost before fees: cost + shipping. */
  totalCostCents: number;
  /** Payment fee at the recommended price, in cents. */
  paymentFeeCents: number;
  /** Expected refund cost at the recommended price, in cents. */
  expectedRefundCents: number;
  /** Ad allocation at the recommended price, in cents. */
  adAllocationCents: number;
  /** Profit left at the recommended price after cost, shipping, fees and refunds, in cents. */
  profitCents: number;
  /** Profit as a share of the selling price, in percent. */
  marginPercent: number;
  /** True when the competitor price capped the recommendation. */
  cappedByCompetitor: boolean;
  /** Plain-language explanation of the result. */
  explanation: string;
  /**
   * The price_history record server code should insert (migration 0007).
   * Present only when a PriceHistoryContext was passed; null otherwise,
   * because a price cannot be traced without a product id.
   */
  priceHistory: PriceHistoryRecord | null;
}

export const DEFAULT_PAYMENT_FEE_RATE = 0.029;
export const DEFAULT_REFUND_RATE = 0.02;
export const DEFAULT_AD_ALLOCATION_RATE = 0.05;
export const DEFAULT_MIN_PROFIT_CENTS = 500;
/** User rule 2026-12-11: 35% margin minimum, 50% when possible. */
export const DEFAULT_MIN_MARGIN_PERCENT = 35;
export const TARGET_MARGIN_PERCENT = 50;

// ---------------------------------------------------------------------------
// Price-history trail (migration 0007, table public.price_history).
// Pure record builders only: these return the row server code would
// insert into price_history once 0007 is live. NOTHING here writes to
// a database, and no cost figure ever reaches the browser through
// this module — price_history is admin-read only (migration 0007),
// so the server must insert these rows with the service-role key and
// never return them to a customer-facing page.
// ---------------------------------------------------------------------------

/** Context that lets a pricing result be traced to a product. */
export interface PriceHistoryContext {
  /** DB product uuid once live; the seed slug in local / dry-run use. Server code must map slug → uuid before inserting. */
  productId: string;
  supplierId?: string | null;
  /** Previous retail price, in cents. Null when the product had no price yet. */
  oldPriceCents?: number | null;
  /** Previous supplier cost, in cents. Null when unknown. */
  oldCostCents?: number | null;
  /** Why the price was (re)computed, e.g. "supplier cost changed". */
  reason?: string;
  /** Profile id of the admin / worker that triggered the change, if any. */
  changedBy?: string | null;
}

/** One price_history row, field names matching migration 0007. */
export interface PriceHistoryRecord {
  product_id: string;
  supplier_id: string | null;
  old_price_cents: number | null;
  new_price_cents: number | null;
  old_cost_cents: number | null;
  new_cost_cents: number | null;
  reason: string;
  changed_by: string | null;
  created_at: string;
}

function assertCentsOrNull(value: number | null | undefined, field: string): number | null {
  if (value == null) return null;
  if (!Number.isInteger(value) || value < 0) {
    throw new Error(`price_history: ${field} must be a non-negative integer number of cents, got ${value}`);
  }
  return value;
}

/** Build one price_history record. Throws on an empty product id, an empty reason, or a negative cent amount. */
export function buildPriceHistoryRecord(input: {
  productId: string;
  supplierId?: string | null;
  oldPriceCents?: number | null;
  newPriceCents?: number | null;
  oldCostCents?: number | null;
  newCostCents?: number | null;
  reason: string;
  changedBy?: string | null;
  createdAt?: string;
}): PriceHistoryRecord {
  if (!input.productId || typeof input.productId !== "string") {
    throw new Error("price_history: productId is required");
  }
  if (!input.reason || !input.reason.trim()) {
    throw new Error("price_history: reason is required");
  }
  return {
    product_id: input.productId,
    supplier_id: input.supplierId ?? null,
    old_price_cents: assertCentsOrNull(input.oldPriceCents, "old_price_cents"),
    new_price_cents: assertCentsOrNull(input.newPriceCents, "new_price_cents"),
    old_cost_cents: assertCentsOrNull(input.oldCostCents, "old_cost_cents"),
    new_cost_cents: assertCentsOrNull(input.newCostCents, "new_cost_cents"),
    reason: input.reason.trim(),
    changed_by: input.changedBy ?? null,
    created_at: input.createdAt ?? new Date().toISOString(),
  };
}

/** Round a cent amount up to the next .99 price (e.g. 5258 -> 5299). */
export function roundUpTo99(cents: number): number {
  if (cents <= 0) return 99;
  const dollars = Math.ceil(cents / 100);
  const candidate = dollars * 100 - 1;
  return candidate >= cents ? candidate : candidate + 100;
}

export function computeRetailPrice(inputs: PricingInputs, context?: PriceHistoryContext): PricingResult {
  const cost = Math.max(0, Math.round(inputs.costCents));
  const shipping = Math.max(0, Math.round(inputs.shippingCents));
  const feeRate = inputs.paymentFeeRate ?? DEFAULT_PAYMENT_FEE_RATE;
  const refundRate = inputs.expectedRefundRate ?? DEFAULT_REFUND_RATE;
  const adRate = inputs.adAllocationRate ?? DEFAULT_AD_ALLOCATION_RATE;
  const minProfit = Math.max(0, Math.round(inputs.minProfitCents ?? DEFAULT_MIN_PROFIT_CENTS));
  const minMargin = inputs.minMarginPercent ?? DEFAULT_MIN_MARGIN_PERCENT;
  if (!(minMargin >= 0 && minMargin < 100)) {
    throw new Error(`minMarginPercent must be 0–<100, got ${minMargin}`);
  }

  const totalCost = cost + shipping;
  const floor = totalCost + minProfit;
  const keptRate = 1 - feeRate - refundRate - adRate;
  if (keptRate <= 0) {
    throw new Error(
      `payment fee (${(feeRate * 100).toFixed(1)}%) + refund rate (${(refundRate * 100).toFixed(1)}%) + ad allocation (${(adRate * 100).toFixed(1)}%) must be below 100% of the price`,
    );
  }
  // Margin floor: profit = price*keptRate - totalCost must be at
  // least minMargin% of price, so price >= totalCost / (keptRate -
  // minMargin/100). When fees+refunds+margin leave no room, the
  // margin floor is unreachable at any price — fail loudly instead
  // of silently pricing below it.
  const marginKeptRate = keptRate - minMargin / 100;
  if (marginKeptRate <= 0) {
    throw new Error(
      `margin floor ${minMargin}% + fees/refunds/ads (${((feeRate + refundRate + adRate) * 100).toFixed(1)}%) leaves no room in the price`,
    );
  }
  const marginFloor = Math.ceil(totalCost / marginKeptRate);
  const rawPrice = Math.max(Math.ceil(floor / keptRate), marginFloor);
  let price = roundUpTo99(rawPrice);
  let cappedByCompetitor = false;
  if (inputs.competitorPriceCents != null && inputs.competitorPriceCents > 0) {
    const competitor = Math.round(inputs.competitorPriceCents);
    if (competitor >= floor && competitor >= marginFloor && competitor < price) {
      price = competitor;
      cappedByCompetitor = true;
    }
    // If the competitor price is below the floor, it is ignored — the
    // floor always wins, and the product should be re-sourced instead.
  }

  const paymentFee = Math.round(price * feeRate);
  const expectedRefund = Math.round(price * refundRate);
  const adAllocation = Math.round(price * adRate);
  const profit = price - totalCost - paymentFee - expectedRefund - adAllocation;
  const margin = price > 0 ? (profit / price) * 100 : 0;

  return {
    priceCents: price,
    floorPriceCents: floor,
    marginFloorPriceCents: marginFloor,
    totalCostCents: totalCost,
    paymentFeeCents: paymentFee,
    expectedRefundCents: expectedRefund,
    adAllocationCents: adAllocation,
    profitCents: profit,
    marginPercent: margin,
    cappedByCompetitor,
    explanation: cappedByCompetitor
      ? `Priced at the competitor price $${(price / 100).toFixed(2)} (floor $${(floor / 100).toFixed(2)}), profit $${(profit / 100).toFixed(2)} after fees and refunds.`
      : `Cost $${(cost / 100).toFixed(2)} + shipping $${(shipping / 100).toFixed(2)} + min profit $${(minProfit / 100).toFixed(2)} = floor $${(floor / 100).toFixed(2)}; ${minMargin}% margin floor $${(marginFloor / 100).toFixed(2)}; price $${(price / 100).toFixed(2)} leaves $${(profit / 100).toFixed(2)} profit (${margin.toFixed(1)}% margin) after fees and refunds.`,
    priceHistory: context
      ? buildPriceHistoryRecord({
          productId: context.productId,
          supplierId: context.supplierId ?? null,
          oldPriceCents: context.oldPriceCents ?? null,
          newPriceCents: price,
          oldCostCents: context.oldCostCents ?? null,
          newCostCents: cost,
          reason: context.reason ?? "Smart pricing recompute",
          changedBy: context.changedBy ?? null,
        })
      : null,
  };
}

/**
 * Re-price a product when a supplier cost changes. Returns the new
 * recommended price, or the old price when it still covers the new
 * cost (prices only move when they have to, and never below the floor).
 *
 * When a PriceHistoryContext is passed AND the price actually changes,
 * the result also carries the price_history record server code should
 * insert (migration 0007). When the price does not change there is
 * nothing to record, so priceHistory is null; when no context is
 * passed there is no product to attribute the change to, so it is
 * null too.
 */
export function adjustPriceOnCostChange(
  currentPriceCents: number,
  inputs: PricingInputs,
  context?: PriceHistoryContext,
): { priceCents: number; changed: boolean; reason: string; priceHistory: PriceHistoryRecord | null } {
  const next = computeRetailPrice(inputs);
  if (currentPriceCents >= next.priceCents && currentPriceCents >= next.floorPriceCents) {
    return {
      priceCents: currentPriceCents,
      changed: false,
      reason: `Current price $${(currentPriceCents / 100).toFixed(2)} still covers the new cost (floor $${(next.floorPriceCents / 100).toFixed(2)}).`,
      priceHistory: null,
    };
  }
  return {
    priceCents: next.priceCents,
    changed: true,
    reason: `Cost changed — new recommended price $${(next.priceCents / 100).toFixed(2)} (floor $${(next.floorPriceCents / 100).toFixed(2)}). ${next.explanation}`,
    priceHistory: context
      ? buildPriceHistoryRecord({
          productId: context.productId,
          supplierId: context.supplierId ?? null,
          oldPriceCents: currentPriceCents,
          newPriceCents: next.priceCents,
          oldCostCents: context.oldCostCents ?? null,
          newCostCents: Math.max(0, Math.round(inputs.costCents)),
          reason: context.reason ?? "Supplier cost changed",
          changedBy: context.changedBy ?? null,
        })
      : null,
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

// ---------------------------------------------------------------------------
// Blueprint part 2 (2026-12-11): category gross-margin targets,
// contribution aim, and the contribution pricing formula.
//
// Gross margin (price - landed cost) / price is the category target
// below. Contribution margin is what remains after payment fees, ad
// allocation and returns — aim 15–20% of price. The user's hard
// floor stays 35% (DEFAULT_MIN_MARGIN_PERCENT): no category target
// or formula result may price below it without explicit approval.
// ---------------------------------------------------------------------------

export interface CategoryMarginTarget {
  /** Gross-margin range to aim for, percent of selling price. */
  minPercent: number;
  maxPercent: number;
  /** Default gross-margin target when pricing a new product. */
  defaultPercent: number;
}

export const CATEGORY_MARGIN_TARGETS: Record<string, CategoryMarginTarget> = {
  "Home & Kitchen": { minPercent: 40, maxPercent: 50, defaultPercent: 45 },
  "Pet Supplies": { minPercent: 40, maxPercent: 50, defaultPercent: 45 },
  "Car Accessories": { minPercent: 40, maxPercent: 50, defaultPercent: 45 },
  Automotive: { minPercent: 40, maxPercent: 50, defaultPercent: 45 },
  "Toys & Games": { minPercent: 40, maxPercent: 50, defaultPercent: 45 },
  "Sports & Fitness": { minPercent: 40, maxPercent: 50, defaultPercent: 45 },
  Clothing: { minPercent: 45, maxPercent: 55, defaultPercent: 50 },
  "Fashion & Accessories": { minPercent: 45, maxPercent: 55, defaultPercent: 50 },
  Accessories: { minPercent: 45, maxPercent: 55, defaultPercent: 50 },
  "Beauty & Personal Care": { minPercent: 45, maxPercent: 55, defaultPercent: 50 },
  Beauty: { minPercent: 45, maxPercent: 55, defaultPercent: 50 },
  "Electronics & Accessories": { minPercent: 25, maxPercent: 40, defaultPercent: 35 },
  Electronics: { minPercent: 25, maxPercent: 40, defaultPercent: 35 },
};

/** Contribution-margin aim after ads/fees/returns, percent of price. */
export const CONTRIBUTION_AIM = { minPercent: 15, maxPercent: 20 } as const;

/** Category gross-margin target; unknown categories use Home's 45%. */
export function categoryMarginTarget(category?: string | null): CategoryMarginTarget {
  return (
    (category ? CATEGORY_MARGIN_TARGETS[category] : undefined) ??
    CATEGORY_MARGIN_TARGETS["Home & Kitchen"]
  );
}

/**
 * Blueprint pricing formula:
 *   P = (landed cost + fixed fees) /
 *       (1 - payment% - ad% - returns% - desired contribution%)
 * Rates are fractions (0.029 = 2.9%); desiredContributionPercent is
 * a percent (17.5 = 17.5%, inside the 15–20% aim). Returns the
 * exact price in cents, rounded UP so contribution never dips
 * below the desired level. Throws when the percentages leave no
 * room in the price.
 */
export function priceForContribution(inputs: {
  landedCostCents: number;
  fixedFeesCents?: number;
  paymentFeeRate?: number;
  adAllocationRate?: number;
  expectedRefundRate?: number;
  desiredContributionPercent: number;
}): number {
  const landed = Math.max(0, Math.round(inputs.landedCostCents));
  const fixed = Math.max(0, Math.round(inputs.fixedFeesCents ?? 0));
  const kept =
    1 -
    (inputs.paymentFeeRate ?? DEFAULT_PAYMENT_FEE_RATE) -
    (inputs.adAllocationRate ?? DEFAULT_AD_ALLOCATION_RATE) -
    (inputs.expectedRefundRate ?? DEFAULT_REFUND_RATE) -
    inputs.desiredContributionPercent / 100;
  if (kept <= 0) {
    throw new Error(
      "payment% + ad% + returns% + desired contribution% must be below 100% of the price",
    );
  }
  return Math.ceil((landed + fixed) / kept);
}
