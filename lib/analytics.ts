// NED SPEND — analytics engine (Batch 9, pure functions, no network).
//
// What this does: from order records passed in, compute revenue,
// supplier cost, shipping, payment fees, refunds, gross profit and
// margin %, overall and grouped by day, product and supplier.
//
// Honesty rules:
//   - The input is the only source of truth. With no orders the
//     result is zeros and empty groups — sales are NEVER invented.
//   - Cancelled and pending orders contribute nothing: only paid and
//     refunded orders count as sales (a refunded order still counts
//     its revenue, reduced by its refund amount).
//   - Gross profit = revenue − supplier cost − shipping − payment
//     fees − refunds. Every cost the pricing engine charges against
//     a sale is in the number; nothing is hidden.
//
// Server-only: order records carry supplier costs. Never import this
// module from a client component.

export type AnalyticsOrderStatus = "paid" | "refunded" | "cancelled" | "pending";

export interface AnalyticsOrderItem {
  productSlug: string;
  productName: string;
  supplierId: string;
  supplierName: string;
  quantity: number;
  /** What the customer paid for this line, in cents. */
  revenueCents: number;
  /** Supplier cost + shipping for this line, in cents. */
  costCents: number;
}

export interface AnalyticsOrder {
  orderId: string;
  placedAt: string;
  status: AnalyticsOrderStatus;
  /** Customer total for the order, in cents. */
  revenueCents: number;
  /** Supplier product cost for the order, in cents. */
  supplierCostCents: number;
  /** Supplier shipping for the order, in cents. */
  shippingCents: number;
  /** Payment processing fees for the order, in cents. */
  paymentFeeCents: number;
  /** Refunds issued for the order, in cents (0 when none). */
  refundCents: number;
  items: AnalyticsOrderItem[];
}

export interface AnalyticsTotals {
  orders: number;
  revenueCents: number;
  supplierCostCents: number;
  shippingCents: number;
  paymentFeeCents: number;
  refundCents: number;
  /** revenue − supplier cost − shipping − fees − refunds. */
  grossProfitCents: number;
  /** Gross profit as a share of revenue, in percent. 0 when revenue is 0. */
  marginPercent: number;
}

export interface ProductAnalytics extends AnalyticsTotals {
  productSlug: string;
  productName: string;
  unitsSold: number;
}

export interface SupplierAnalytics extends AnalyticsTotals {
  supplierId: string;
  supplierName: string;
}

export interface DayAnalytics extends AnalyticsTotals {
  /** YYYY-MM-DD. */
  day: string;
}

export interface AnalyticsReport {
  totals: AnalyticsTotals;
  byProduct: ProductAnalytics[];
  bySupplier: SupplierAnalytics[];
  byDay: DayAnalytics[];
}

export interface AnalyticsOptions {
  /** Include only orders placed on or after this ISO date. */
  from?: string;
  /** Include only orders placed on or before this ISO date. */
  to?: string;
}

function emptyTotals(): AnalyticsTotals {
  return {
    orders: 0,
    revenueCents: 0,
    supplierCostCents: 0,
    shippingCents: 0,
    paymentFeeCents: 0,
    refundCents: 0,
    grossProfitCents: 0,
    marginPercent: 0,
  };
}

function validateOrder(order: AnalyticsOrder): void {
  const amounts: [string, number][] = [
    ["revenueCents", order.revenueCents],
    ["supplierCostCents", order.supplierCostCents],
    ["shippingCents", order.shippingCents],
    ["paymentFeeCents", order.paymentFeeCents],
    ["refundCents", order.refundCents],
  ];
  for (const [name, value] of amounts) {
    if (!Number.isFinite(value) || value < 0) {
      throw new Error(`analytics: order ${order.orderId} has an invalid ${name} (${value}).`);
    }
  }
  if (Number.isNaN(Date.parse(order.placedAt))) {
    throw new Error(`analytics: order ${order.orderId} has an invalid placedAt (${order.placedAt}).`);
  }
  for (const item of order.items) {
    if (item.quantity < 1 || item.revenueCents < 0 || item.costCents < 0) {
      throw new Error(`analytics: order ${order.orderId} has an invalid item (${item.productSlug}).`);
    }
  }
}

function finalizeTotals(totals: AnalyticsTotals): AnalyticsTotals {
  totals.grossProfitCents =
    totals.revenueCents -
    totals.supplierCostCents -
    totals.shippingCents -
    totals.paymentFeeCents -
    totals.refundCents;
  totals.marginPercent =
    totals.revenueCents > 0
      ? (totals.grossProfitCents / totals.revenueCents) * 100
      : 0;
  return totals;
}

function addOrder(totals: AnalyticsTotals, order: AnalyticsOrder): void {
  totals.orders += 1;
  totals.revenueCents += order.revenueCents;
  totals.supplierCostCents += order.supplierCostCents;
  totals.shippingCents += order.shippingCents;
  totals.paymentFeeCents += order.paymentFeeCents;
  totals.refundCents += order.refundCents;
}

/** Counted as a sale: paid, or refunded (revenue kept, refund deducted). */
function isCounted(order: AnalyticsOrder): boolean {
  return order.status === "paid" || order.status === "refunded";
}

export function computeAnalytics(
  orders: AnalyticsOrder[],
  options: AnalyticsOptions = {},
): AnalyticsReport {
  const from = options.from ? Date.parse(options.from) : Number.NEGATIVE_INFINITY;
  const to = options.to ? Date.parse(options.to) : Number.POSITIVE_INFINITY;
  if (Number.isNaN(from)) throw new Error(`analytics: invalid from date (${options.from}).`);
  if (Number.isNaN(to)) throw new Error(`analytics: invalid to date (${options.to}).`);

  const totals = emptyTotals();
  const byProduct = new Map<string, ProductAnalytics>();
  const bySupplier = new Map<string, SupplierAnalytics>();
  const byDay = new Map<string, DayAnalytics>();

  for (const order of orders) {
    validateOrder(order);
    if (!isCounted(order)) continue;
    const placed = Date.parse(order.placedAt);
    if (placed < from || placed > to) continue;

    addOrder(totals, order);

    const day = order.placedAt.slice(0, 10);
    const dayEntry = byDay.get(day) ?? { day, ...emptyTotals() };
    addOrder(dayEntry, order);
    byDay.set(day, dayEntry);

    for (const item of order.items) {
      const product = byProduct.get(item.productSlug) ?? {
        productSlug: item.productSlug,
        productName: item.productName,
        unitsSold: 0,
        ...emptyTotals(),
      };
      product.unitsSold += item.quantity;
      product.orders += 1;
      product.revenueCents += item.revenueCents;
      product.supplierCostCents += item.costCents;
      byProduct.set(item.productSlug, product);

      const supplier = bySupplier.get(item.supplierId) ?? {
        supplierId: item.supplierId,
        supplierName: item.supplierName,
        ...emptyTotals(),
      };
      supplier.orders += 1;
      supplier.revenueCents += item.revenueCents;
      supplier.supplierCostCents += item.costCents;
      bySupplier.set(item.supplierId, supplier);
    }
  }

  finalizeTotals(totals);
  for (const entry of byProduct.values()) finalizeTotals(entry);
  for (const entry of bySupplier.values()) finalizeTotals(entry);
  for (const entry of byDay.values()) finalizeTotals(entry);

  const byRevenue = (a: AnalyticsTotals, b: AnalyticsTotals) => b.revenueCents - a.revenueCents;
  return {
    totals,
    byProduct: [...byProduct.values()].sort(byRevenue),
    bySupplier: [...bySupplier.values()].sort(byRevenue),
    byDay: [...byDay.values()].sort((a, b) => a.day.localeCompare(b.day)),
  };
}
