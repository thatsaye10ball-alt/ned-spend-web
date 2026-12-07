// NED SPEND — QA tests (run with `npm test`, no network, no DB).
//
// Covers the three things that must never silently break:
//   1. Supplier selection: the spec example picks Supplier C, not the
//      cheapest (B) and not the biggest-stock slow one (A).
//   2. Smart pricing: the user's $30 cost / $5 shipping / $54.99
//      example, the minimum-profit floor, and price rising when cost rises.
//   3. Order engine + cart math: a valid cart routes, an out-of-stock
//      line and a below-floor-margin line go to the exception queue.

import assert from "node:assert";
import {
  selectBestSupplier,
  type SupplierOffer,
} from "../lib/supplier-selection";
import {
  computeRetailPrice,
  adjustPriceOnCostChange,
  buildPriceHistoryRecord,
  cartSubtotalCents,
} from "../lib/smart-pricing";
import { buildOrder, buildOrderEvents } from "../lib/order-engine";
import { importFeed, parseCsv } from "../lib/feed-import";
import {
  searchProducts,
  filterProducts,
  getInventoryStatus,
  getCategoryBySlug,
  CATEGORIES,
} from "../lib/catalog";
import { SEED_PRODUCTS } from "../lib/seed-products";
import {
  buildCheckoutSummary,
  formatCents,
} from "../lib/checkout-summary";
import {
  validateReturnRequest,
  buildReturnDraft,
  RETURN_DRAFTS_KEY,
} from "../lib/returns";
import { cn } from "../lib/utils";
import { buttonVariants } from "../components/ui/button";
import { badgeVariants } from "../components/ui/badge";
import {
  stockBadgeVariant,
  syncBadgeVariant,
} from "../components/ui/stock-badge";

let passed = 0;
function test(name: string, fn: () => void): void {
  try {
    fn();
    passed++;
    console.log(`  PASS ${name}`);
  } catch (err) {
    console.error(`  FAIL ${name}: ${err instanceof Error ? err.message : err}`);
    process.exitCode = 1;
  }
}

const NOW = new Date();
const FRESH = new Date(NOW.getTime() - 2 * 60 * 60 * 1000).toISOString();

function specOffer(
  id: string,
  name: string,
  costCents: number,
  stock: number,
  deliveryMax: number,
  reliability: number,
): SupplierOffer {
  return {
    id,
    supplierId: `supplier-${id}`,
    supplierName: name,
    costCents,
    shippingCents: 0,
    deliveryDaysMin: 1,
    deliveryDaysMax: deliveryMax,
    stockQuantity: stock,
    reservedQuantity: 0,
    lastSyncedAt: FRESH,
    syncStatus: "ok",
    reliabilityScore: reliability,
    cancellationRate: 0.01,
    isApproved: true,
    supplierStatus: "active",
  };
}

console.log("Supplier selection");
test("spec example picks Supplier C (fast + reliable, not cheapest)", () => {
  const offers = [
    specOffer("a", "Supplier A", 1200, 35, 3, 80),
    specOffer("b", "Supplier B", 1000, 4, 8, 70),
    specOffer("c", "Supplier C", 1300, 120, 2, 94),
  ];
  const result = selectBestSupplier(3000, offers, 1);
  assert.strictEqual(result.selected?.offer.supplierName, "Supplier C");
  assert.strictEqual(result.backup?.offer.supplierName, "Supplier A");
  assert.strictEqual(result.exception, null);
});
test("no eligible supplier -> exception, never a blind pick", () => {
  const offers = [specOffer("b", "Supplier B", 1000, 0, 8, 70)];
  const result = selectBestSupplier(3000, offers, 1);
  assert.strictEqual(result.selected, null);
  assert.strictEqual(result.exception?.reason, "no_eligible_supplier");
});
test("margin below the 50% floor -> margin_below_floor exception", () => {
  const offers = [specOffer("a", "Supplier A", 2600, 100, 3, 90)];
  const result = selectBestSupplier(3000, offers, 1);
  assert.strictEqual(result.selected, null);
  assert.strictEqual(result.exception?.reason, "margin_below_floor");
});

console.log("Smart pricing");
test("user example: $30 cost + $5 shipping, $54.99 selling, profit stays above a $15 floor", () => {
  const r = computeRetailPrice({
    costCents: 3000,
    shippingCents: 500,
    paymentFeeRate: 0.029,
    expectedRefundRate: 0.02,
    minProfitCents: 1500,
  });
  // Floor is $50.00; the recommended price must cover it and leave
  // at least the $15 minimum profit after fees and refunds.
  assert.ok(r.priceCents >= r.floorPriceCents, `price $${r.priceCents / 100} below floor $${r.floorPriceCents / 100}`);
  assert.ok(r.profitCents >= 1500, `profit $${r.profitCents / 100} below the $15 minimum`);
  assert.strictEqual(r.floorPriceCents, 5000);
});
test("price never goes below the floor, even with high fees", () => {
  const r = computeRetailPrice({
    costCents: 3000,
    shippingCents: 500,
    paymentFeeRate: 0.1,
    expectedRefundRate: 0.1,
    minProfitCents: 1500,
  });
  assert.ok(r.priceCents >= 5000);
  assert.ok(r.profitCents >= 1500);
});
test("price rises when the supplier cost rises", () => {
  const low = computeRetailPrice({ costCents: 1000, shippingCents: 200, minProfitCents: 500 });
  const high = computeRetailPrice({ costCents: 2000, shippingCents: 200, minProfitCents: 500 });
  assert.ok(high.priceCents > low.priceCents);
});
test("adjustPriceOnCostChange keeps a price that still covers the new cost", () => {
  const result = adjustPriceOnCostChange(5499, {
    costCents: 3000,
    shippingCents: 500,
    minProfitCents: 1500,
  });
  assert.strictEqual(result.changed, false);
  assert.strictEqual(result.priceCents, 5499);
});
test("adjustPriceOnCostChange raises a price the new cost breaks", () => {
  const result = adjustPriceOnCostChange(5499, {
    costCents: 4500,
    shippingCents: 500,
    minProfitCents: 1500,
  });
  assert.strictEqual(result.changed, true);
  assert.ok(result.priceCents > 5499);
});

console.log("Price-history trail (migration 0007)");
test("computeRetailPrice with context returns a price_history record", () => {
  const r = computeRetailPrice(
    { costCents: 3000, shippingCents: 500, minProfitCents: 1500 },
    {
      productId: "trunk-command-kit",
      supplierId: "supplier-c",
      oldPriceCents: 4499,
      oldCostCents: 2500,
      reason: "Supplier cost changed",
    },
  );
  assert.ok(r.priceHistory);
  assert.strictEqual(r.priceHistory?.product_id, "trunk-command-kit");
  assert.strictEqual(r.priceHistory?.supplier_id, "supplier-c");
  assert.strictEqual(r.priceHistory?.old_price_cents, 4499);
  assert.strictEqual(r.priceHistory?.new_price_cents, r.priceCents);
  assert.strictEqual(r.priceHistory?.old_cost_cents, 2500);
  assert.strictEqual(r.priceHistory?.new_cost_cents, 3000);
  assert.strictEqual(r.priceHistory?.reason, "Supplier cost changed");
  assert.ok(!Number.isNaN(Date.parse(r.priceHistory?.created_at ?? "")));
});
test("computeRetailPrice without context has no price_history record", () => {
  const r = computeRetailPrice({ costCents: 3000, shippingCents: 500, minProfitCents: 1500 });
  assert.strictEqual(r.priceHistory, null);
});
test("adjustPriceOnCostChange with context records the change; unchanged price records nothing", () => {
  const changed = adjustPriceOnCostChange(
    5499,
    { costCents: 4500, shippingCents: 500, minProfitCents: 1500 },
    { productId: "trunk-command-kit", oldCostCents: 3000, reason: "Supplier cost changed" },
  );
  assert.strictEqual(changed.changed, true);
  assert.ok(changed.priceHistory);
  assert.strictEqual(changed.priceHistory?.old_price_cents, 5499);
  assert.strictEqual(changed.priceHistory?.new_price_cents, changed.priceCents);
  assert.strictEqual(changed.priceHistory?.old_cost_cents, 3000);
  assert.strictEqual(changed.priceHistory?.new_cost_cents, 4500);

  const unchanged = adjustPriceOnCostChange(
    5499,
    { costCents: 3000, shippingCents: 500, minProfitCents: 1500 },
    { productId: "trunk-command-kit", oldCostCents: 3000 },
  );
  assert.strictEqual(unchanged.changed, false);
  assert.strictEqual(unchanged.priceHistory, null);
});
test("buildPriceHistoryRecord rejects a negative amount and an empty reason", () => {
  assert.throws(
    () =>
      buildPriceHistoryRecord({
        productId: "p1",
        newPriceCents: -1,
        reason: "x",
      }),
    /new_price_cents/,
  );
  assert.throws(
    () =>
      buildPriceHistoryRecord({
        productId: "p1",
        newPriceCents: 100,
        reason: "   ",
      }),
    /reason/,
  );
});

console.log("Order engine + cart math");
test("cart subtotal: 2 x $44.99 + 1 x $39.99 = $129.97", () => {
  assert.strictEqual(
    cartSubtotalCents([
      { priceCents: 4499, quantity: 2 },
      { priceCents: 3999, quantity: 1 },
    ]),
    12997,
  );
});
test("valid cart routes to the best supplier and groups by supplier", () => {
  const draft = buildOrder(
    [{ slug: "trunk-command-kit", quantity: 1 }],
    [{ slug: "trunk-command-kit", name: "Trunk Command Kit", priceCents: 4499, availableStock: 324 }],
    {
      "trunk-command-kit": [
        specOffer("a", "Supplier A", 916, 120, 12, 82),
        specOffer("c", "Supplier C", 1050, 200, 4, 94),
      ],
    },
  );
  assert.strictEqual(draft.status, "ready_to_route");
  assert.strictEqual(draft.lines[0].supplierName, "Supplier C");
  assert.strictEqual(draft.supplierOrders.length, 1);
  assert.strictEqual(draft.subtotalCents, 4499);
});
test("out-of-stock line goes to the exception queue", () => {
  const draft = buildOrder(
    [{ slug: "closet-refresh-kit", quantity: 99 }],
    [{ slug: "closet-refresh-kit", name: "Closet Refresh Kit", priceCents: 4799, availableStock: 8 }],
    { "closet-refresh-kit": [specOffer("a", "Supplier A", 2139, 5, 12, 82)] },
  );
  assert.strictEqual(draft.status, "exception");
  assert.strictEqual(draft.exceptions[0].reason, "out_of_stock");
  assert.strictEqual(draft.lines.length, 0);
});
test("unknown product goes to the exception queue", () => {
  const draft = buildOrder([{ slug: "no-such-product", quantity: 1 }], [], {});
  assert.strictEqual(draft.status, "exception");
  assert.strictEqual(draft.exceptions[0].reason, "unknown_product");
});

console.log("Order-events trail (migration 0007)");
test("routed order returns order_placed, payment_pending, one supplier_routed per supplier", () => {
  const draft = buildOrder(
    [
      { slug: "trunk-command-kit", quantity: 1 },
      { slug: "fur-free-home-kit", quantity: 1 },
    ],
    [
      { slug: "trunk-command-kit", name: "Trunk Command Kit", priceCents: 4499, availableStock: 324 },
      { slug: "fur-free-home-kit", name: "Fur-Free Home Kit", priceCents: 3999, availableStock: 376 },
    ],
    {
      "trunk-command-kit": [specOffer("c", "Supplier C", 1050, 200, 4, 94)],
      "fur-free-home-kit": [specOffer("a", "Supplier A", 780, 150, 12, 84)],
    },
  );
  assert.strictEqual(draft.status, "ready_to_route");
  assert.strictEqual(draft.supplierOrders.length, 2);
  assert.strictEqual(draft.events.length, 4);
  assert.deepStrictEqual(
    draft.events.map((e) => e.event_type),
    ["order_placed", "payment_pending", "supplier_routed", "supplier_routed"],
  );
  assert.ok(draft.events.every((e) => e.order_id === draft.orderId));
  assert.ok(draft.events[2].message.includes("Supplier C"));
  assert.ok(draft.events[3].message.includes("Supplier A"));
  assert.ok(draft.events[1].message.includes("not sent until payment is confirmed"));
  assert.ok(draft.events.every((e) => !Number.isNaN(Date.parse(e.created_at))));
});
test("exception draft returns no order events — no order row exists to write against", () => {
  const draft = buildOrder(
    [{ slug: "closet-refresh-kit", quantity: 99 }],
    [{ slug: "closet-refresh-kit", name: "Closet Refresh Kit", priceCents: 4799, availableStock: 8 }],
    { "closet-refresh-kit": [specOffer("a", "Supplier A", 2139, 5, 12, 82)] },
  );
  assert.strictEqual(draft.status, "exception");
  assert.deepStrictEqual(draft.events, []);
});
test("buildOrderEvents is a pure builder: one supplier order, one routed event", () => {
  const events = buildOrderEvents(
    "NED-TEST-1",
    "ready_to_route",
    [],
    [
      {
        supplierId: "s1",
        supplierName: "Supplier C",
        lines: [],
        subtotalCostCents: 1050,
        status: "pending",
      },
    ],
    4499,
    "2026-12-07T00:00:00.000Z",
  );
  assert.strictEqual(events.length, 3);
  assert.strictEqual(events[0].event_type, "order_placed");
  assert.strictEqual(events[2].event_type, "supplier_routed");
  assert.strictEqual(events[2].created_at, "2026-12-07T00:00:00.000Z");
});

console.log("Product importer (CSV feed → catalog mapping)");
const SAMPLE_FEED = [
  "product_slug,supplier_name,supplier_sku,cost_cents,shipping_cents,delivery_days_min,delivery_days_max,stock_quantity,reliability_score,cancellation_rate,is_approved,supplier_product_id",
  "trunk-command-kit,Seed Supplier A,TRUNK-A-001,916,0,7,12,120,82,0.04,true,",
  "fur-free-home-kit,Seed Supplier C,FUR-C-001,890,80,2,4,220,95,0.01,true,",
  "closet-refresh-kit,Seed Supplier B,CLOSET-B-001,-5,100,9,14,3,70,0.10,false,",
  "no-such-product,Seed Supplier A,NOPE-001,100,0,1,2,10,80,0.01,true,",
].join("\n");
const CATALOG = SEED_PRODUCTS.map((p) => ({ slug: p.slug, name: p.name }));
test("importer maps valid rows to existing products (insert vs update)", () => {
  const existing = new Set(["trunk-command-kit|Seed Supplier A|TRUNK-A-001"]);
  const report = importFeed(SAMPLE_FEED, CATALOG, existing);
  assert.strictEqual(report.totalRows, 4);
  assert.strictEqual(report.valid.length, 2);
  assert.strictEqual(report.updated, 1);
  assert.strictEqual(report.inserted, 1);
  assert.strictEqual(report.valid[0].productName, "Trunk Command Kit");
  assert.strictEqual(report.valid[0].action, "update");
  assert.strictEqual(report.valid[1].action, "insert");
});
test("importer rejects a negative-cost row instead of overwriting with it", () => {
  const report = importFeed(SAMPLE_FEED, CATALOG);
  assert.strictEqual(report.rejected.length, 2);
  assert.ok(report.rejected.some((r) => r.reason.includes("cost_cents")));
  assert.ok(!report.valid.some((r) => r.productSlug === "closet-refresh-kit"));
});
test("importer rejects an unknown product_slug — never invents a product", () => {
  const report = importFeed(SAMPLE_FEED, CATALOG);
  assert.ok(report.rejected.some((r) => r.reason.includes('unknown product_slug "no-such-product"')));
});
test("CSV parser handles quoted fields with commas", () => {
  const rows = parseCsv('a,b\n"hello, world",2\n');
  assert.deepStrictEqual(rows, [["a", "b"], ["hello, world", "2"]]);
});

console.log("Catalog: categories, search, filters, inventory status");
test("8 categories exist, matching migration 0001 slugs", () => {
  assert.strictEqual(CATEGORIES.length, 8);
  assert.strictEqual(getCategoryBySlug("car-accessories")?.name, "Car Accessories");
  assert.strictEqual(getCategoryBySlug("nope"), undefined);
});
test("search matches description and category, not just the name", () => {
  assert.strictEqual(searchProducts(SEED_PRODUCTS, "trunk organizer").length, 1);
  assert.strictEqual(searchProducts(SEED_PRODUCTS, "pet").length, 2);
  assert.strictEqual(searchProducts(SEED_PRODUCTS, "closet").length, 2);
  assert.strictEqual(searchProducts(SEED_PRODUCTS, "zzz-no-match").length, 0);
});
test("filters: price range, in-stock only, on-deal only", () => {
  assert.strictEqual(filterProducts(SEED_PRODUCTS, { minPrice: 45 }).length, 2);
  assert.strictEqual(filterProducts(SEED_PRODUCTS, { maxPrice: 40 }).length, 2);
  assert.strictEqual(filterProducts(SEED_PRODUCTS, { onDealOnly: true }).length, 6);
  assert.strictEqual(filterProducts(SEED_PRODUCTS, { categorySlug: "car-accessories" }).length, 2);
  assert.strictEqual(filterProducts(SEED_PRODUCTS, { categorySlug: "electronics-accessories" }).length, 0);
});
test("inventory status: available, low stock, checking (stale), checking (error), out of stock", () => {
  assert.strictEqual(getInventoryStatus({ slug: "trunk-command-kit", availableStock: 324 }).status, "available");
  assert.strictEqual(getInventoryStatus({ slug: "closet-refresh-kit", availableStock: 8 }).status, "low_stock");
  assert.strictEqual(getInventoryStatus({ slug: "cabin-clean-organize-kit", availableStock: 300 }).status, "checking");
  assert.strictEqual(getInventoryStatus({ slug: "pet-car-travel-cleanup-kit", availableStock: 255 }).status, "checking");
  assert.strictEqual(getInventoryStatus({ slug: "trunk-command-kit", availableStock: 0 }).status, "out_of_stock");
  assert.strictEqual(getInventoryStatus({ slug: "trunk-command-kit", availableStock: 0 }).label, "Out of stock");
});

console.log("\nCheckout summary + returns");
test("checkout summary: subtotal + flat shipping, tax $0, totals add up", () => {
  const s = buildCheckoutSummary([
    { priceCents: 3999, quantity: 2 },
    { priceCents: 5499, quantity: 1 },
  ]);
  assert.strictEqual(s.subtotalCents, 13497);
  assert.strictEqual(s.shippingCents, 599);
  assert.strictEqual(s.taxCents, 0);
  assert.strictEqual(s.totalCents, 14096);
  assert.strictEqual(s.itemCount, 3);
  assert.strictEqual(s.isEmpty, false);
  // 2.9% fee + 2% refund reserve are store costs, never added to the total.
  assert.strictEqual(s.paymentFeeEstimateCents, Math.round(14096 * 0.029));
  assert.strictEqual(s.expectedRefundEstimateCents, Math.round(14096 * 0.02));
});
test("checkout summary: empty cart is empty, $0 shipping, $0 total", () => {
  const s = buildCheckoutSummary([]);
  assert.strictEqual(s.isEmpty, true);
  assert.strictEqual(s.subtotalCents, 0);
  assert.strictEqual(s.shippingCents, 0);
  assert.strictEqual(s.totalCents, 0);
});
test("checkout summary: formatCents renders dollars", () => {
  assert.strictEqual(formatCents(14096), "$140.96");
  assert.strictEqual(formatCents(0), "$0.00");
});
test("return validation: missing reason is rejected, valid request passes", () => {
  assert.ok(
    validateReturnRequest({ orderId: "o1", reason: "", reasonDetail: "" })
      .some((p) => p.includes("reason")),
  );
  assert.deepStrictEqual(
    validateReturnRequest({ orderId: "o1", reason: "damaged", reasonDetail: "Cracked on arrival." }),
    [],
  );
});
test("return validation: 'other' needs at least 10 characters of detail", () => {
  assert.ok(
    validateReturnRequest({ orderId: "o1", reason: "other", reasonDetail: "broke" }).length > 0,
  );
  assert.deepStrictEqual(
    validateReturnRequest({ orderId: "o1", reason: "other", reasonDetail: "Arrived in the wrong colour." }),
    [],
  );
});
test("return draft: always pending_review, marked as a local draft, never filed", () => {
  const draft = buildReturnDraft({
    orderId: "o1",
    reason: "defective",
    reasonDetail: "Does not turn on.",
  });
  assert.strictEqual(draft.status, "pending_review");
  assert.strictEqual(draft.localDraft, true);
  assert.strictEqual(typeof draft.savedAt, "string");
  assert.strictEqual(RETURN_DRAFTS_KEY, "ned-spend-return-drafts");
});

console.log("\nUI components (variants + cn helper)");
test("cn merges conflicting Tailwind classes, later wins", () => {
  assert.strictEqual(cn("px-2 py-1", "px-4"), "py-1 px-4");
  assert.strictEqual(cn("bg-brand", "bg-red-500"), "bg-red-500");
  assert.strictEqual(cn("text-sm", undefined, "font-bold"), "text-sm font-bold");
});
test("button variants: default is brand blue, outline is brand text on pale", () => {
  assert.ok(buttonVariants({}).includes("bg-brand"));
  assert.ok(buttonVariants({ variant: "outline" }).includes("text-brand"));
  assert.ok(buttonVariants({ variant: "outline" }).includes("bg-[#f4f8ff]"));
  assert.ok(buttonVariants({ variant: "ghost" }).includes("hover:bg-brand-pale"));
  assert.ok(buttonVariants({ size: "sm" }).includes("h-9"));
});
test("badge variants: success is green, destructive is red, checking is amber", () => {
  assert.ok(badgeVariants({ variant: "success" }).includes("bg-[#e7f6ec]"));
  assert.ok(badgeVariants({ variant: "destructive" }).includes("text-[#b3261e]"));
  assert.ok(badgeVariants({ variant: "checking" }).includes("bg-[#fff8e6]"));
  assert.ok(badgeVariants({}).includes("bg-brand"));
});
test("stock badge map: available green, low amber, checking amber, out of stock red", () => {
  assert.strictEqual(stockBadgeVariant.available, "success");
  assert.strictEqual(stockBadgeVariant.low_stock, "warning");
  assert.strictEqual(stockBadgeVariant.checking, "checking");
  assert.strictEqual(stockBadgeVariant.out_of_stock, "destructive");
});
test("sync badge map: ok green, stale/error/never amber", () => {
  assert.strictEqual(syncBadgeVariant.ok, "success");
  assert.strictEqual(syncBadgeVariant.stale, "checking");
  assert.strictEqual(syncBadgeVariant.error, "checking");
  assert.strictEqual(syncBadgeVariant.never, "checking");
});

console.log(`\n${passed} tests passed${process.exitCode ? " (some failed)" : ""}.`);
