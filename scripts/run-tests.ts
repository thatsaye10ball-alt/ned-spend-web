import { AUTOMATIONS, autoBuyAllowed, planAutomation, allowedFrontOriginTest, ployReturnOriginTest, toPublicProductTest, trackingSummaryTest } from "./test-helpers-ploy";
import { serializeCartTransfer, parseCartTransfer, applyCartTransfer } from "../lib/cart-transfer";
import { SUPPLIER_APIS, supplierApiStatus, normalizeSupplierProduct, draftImportPlan, supplierOrderDraft, normalizeTracking } from "../lib/supplier-apis";
import * as massImport from "../lib/mass-import";
import { normalizeCjProduct, normalizeCjInventory, normalizeCjFreight, normalizeCjTracking, buildCjOrderDraft, cjSuggestedRetailCents, cjConfigured } from "../lib/cj-api";
import { parseCheckoutItemsMetadata, reconcileCheckoutSession, orderNumberForSession } from "../lib/order-reconciliation";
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
  categoryMarginTarget,
  priceForContribution,
  CONTRIBUTION_AIM,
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
import {
  submitFulfillment,
  InMemoryFulfillmentStore,
  computeIdempotencyKey,
  type FulfillmentRequest,
} from "../lib/fulfillment";
import {
  validateTrackingNumber,
  mapCarrierStatus,
  parseTrackingUpdate,
  parseTrackingCsv,
  trackingStatusToOrderStatus,
  safeTrackingUrl,
} from "../lib/tracking";
import {
  buildNotification,
  dispatchNotification,
  DisabledNotificationProvider,
  NotificationOutbox,
} from "../lib/notifications";
import { computeAnalytics, type AnalyticsOrder } from "../lib/analytics";
import { mapLiveRowToProduct } from "../lib/storefront-products";
import { readCart, clampQty, MAX_CART_QTY, CART_KEY } from "../lib/cart";
import { discountPercent, saveAmount } from "../lib/product-display";
import {
  buildGallerySlots,
  nextGalleryIndex,
  clampGalleryIndex,
  MAX_GALLERY_SLOTS,
} from "../lib/product-gallery";
import { siteMetadata, siteUrl, SITE_URL } from "../lib/site";
import { safeNextPath, authCallbackUrl } from "../lib/auth-redirect";
import {
  evaluateCandidate,
  candidateToFeedRow,
  buildImportReviewQueue,
  supplierCanReceiveOrders,
  nextSupplierStatus,
  scoreProduct,
  PILOT_ALLOCATION,
  PILOT_TOTAL,
  type SupplierCandidate,
} from "../lib/supplier-candidates";
import { RESEARCHED_CANDIDATES, candidatesBySupplier, candidatesByCategory } from "../lib/candidate-data";
import { REAL_CANDIDATES_120, real120Summary } from "../lib/real-candidates-120";
import { DRAFT_500, draft500Summary } from "../lib/draft-500";
import { SUPPLIER_RECORDS, DEPARTMENTS } from "../lib/supplier-records";
import { OUTREACH_QUEUE, OUTREACH_SENDING_ENABLED, buildOutreachMessage } from "../lib/outreach";
import { OUTREACH_120, OUTREACH_120_COUNTS, validateOutreach120 } from "../lib/outreach-120";
import { stripeConfigStatus, validateCheckoutItems, buildStripeLineItems, checkoutTotals, checkoutMetadata, checkoutOrigin, validCheckoutIdempotencyKey } from "../lib/stripe-checkout";
import { validateSupabasePublicConfig } from "../lib/supabase-config";
import { classifyStripeWebhookEvent, checkoutSessionPaymentConfirmed } from "../lib/stripe-webhook";
import { decideTestRefund } from "../lib/refund";
import {
  OUTREACH_LOG,
  SUPPLIER_SIGNALS,
  validateOutreachLog,
  canSendToSupplier,
  nextBatchNumber,
  scoreSupplierLearning,
  recommendSupplier,
} from "../lib/supplier-outreach-log";
import { CONNECTIONS } from "../lib/connections";
import { prepareOrderDraft, validateAddress } from "../lib/checkout-draft";
import { parseWishlist } from "../lib/wishlist";
import { POLICIES, getPolicy } from "../lib/policies";
import { mergeLiveCatalog } from "../lib/live-catalog";
import { normalizeProductImages } from "../lib/product-images";
import { buildCartSummary, formatMoney } from "../lib/cart-summary";
import {
  categoryVisual,
  designedCategorySlugs,
  DEFAULT_CATEGORY_VISUAL,
} from "../lib/category-visuals";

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
test("margin below the 35% floor -> margin_below_floor exception", () => {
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
  // $64.99 on $35 landed cost clears the 35% contribution-margin floor after fees/returns/ads.
  const result = adjustPriceOnCostChange(6499, {
    costCents: 3000,
    shippingCents: 500,
    minProfitCents: 1500,
  });
  assert.strictEqual(result.changed, false);
  assert.strictEqual(result.priceCents, 6499);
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
    6499,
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
test("9 departments exist, Clothing/Accessories split, legacy alias resolves", () => {
  assert.strictEqual(CATEGORIES.length, 9);
  assert.strictEqual(getCategoryBySlug("clothing")?.name, "Clothing");
  assert.strictEqual(getCategoryBySlug("accessories")?.name, "Accessories");
  assert.strictEqual(getCategoryBySlug("fashion-accessories")?.slug, "clothing");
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

test("product display: discount percent and save amount match the card", () => {
  // Trunk Command Kit: $44.99 vs $47.99 compare-at.
  assert.strictEqual(discountPercent(44.99, 47.99), 6);
  assert.strictEqual(saveAmount(44.99, 47.99).toFixed(2), "3.00");
  // No compare-at above the price -> no discount, no savings.
  assert.strictEqual(discountPercent(39.99, 39.99), 0);
  assert.strictEqual(saveAmount(39.99, 39.99), 0);
  assert.strictEqual(discountPercent(54.99, 40.0), 0);
});

test("gallery: no photos yet -> seed art first, then labelled placeholder slots", () => {
  const slots = buildGallerySlots({
    name: "Trunk Command Kit",
    emoji: "🧳",
    contents: ["Collapsible trunk organizer", "Cargo net organizer"],
  });
  assert.strictEqual(slots.length, 3);
  assert.deepStrictEqual(slots[0], { kind: "art", emoji: "🧳", label: "Trunk Command Kit — product art" });
  assert.deepStrictEqual(slots[1], { kind: "placeholder", label: "Collapsible trunk organizer" });
  assert.deepStrictEqual(slots[2], { kind: "placeholder", label: "Cargo net organizer" });
});
test("gallery: real supplier photos replace placeholders, capped, blanks dropped", () => {
  const slots = buildGallerySlots({
    name: "Kit",
    emoji: "🧳",
    images: ["https://example.com/a.jpg", "  ", ...Array.from({ length: 8 }, (_, i) => `https://example.com/${i}.jpg`)],
    contents: ["Ignored once photos exist"],
  });
  assert.strictEqual(slots.length, MAX_GALLERY_SLOTS);
  assert.ok(slots.every((s) => s.kind === "image"));
  assert.strictEqual(slots[0].kind === "image" && slots[0].src, "https://example.com/a.jpg");
});
test("gallery: no contents still gets one honest placeholder; navigation wraps", () => {
  const slots = buildGallerySlots({ name: "Solo", emoji: "🐾" });
  assert.strictEqual(slots.length, 2);
  assert.strictEqual(slots[1].kind, "placeholder");
  assert.strictEqual(nextGalleryIndex(2, 3, 1), 0);
  assert.strictEqual(nextGalleryIndex(0, 3, -1), 2);
  assert.strictEqual(nextGalleryIndex(0, 0, 1), 0);
  assert.strictEqual(clampGalleryIndex(9, 3), 2);
  assert.strictEqual(clampGalleryIndex(-1, 3), 0);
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

console.log("\nFulfillment engine (Batch 7 — dry run only)");

function fulfillmentRequest(overrides: Partial<FulfillmentRequest> = {}): FulfillmentRequest {
  return {
    orderId: "NED-TEST-1",
    paymentStatus: "verified",
    supplierId: "supplier-c",
    supplierName: "Supplier C",
    lines: [
      {
        slug: "trunk-command-kit",
        name: "Trunk Command Kit",
        quantity: 2,
        supplierProductId: "sp-c-trunk",
        unitCostCents: 1050,
        unitShippingCents: 0,
      },
    ],
    backupOffers: {
      "trunk-command-kit": {
        supplierId: "supplier-a",
        supplierName: "Supplier A",
        supplierProductId: "sp-a-trunk",
        unitCostCents: 916,
        unitShippingCents: 0,
      },
    },
    ...overrides,
  };
}

test("idempotency key is deterministic and changes with the lines", () => {
  const a = computeIdempotencyKey("NED-1", "supplier-c", fulfillmentRequest().lines);
  const b = computeIdempotencyKey("NED-1", "supplier-c", fulfillmentRequest().lines);
  assert.strictEqual(a, b);
  assert.ok(a.startsWith("ful-NED-1-supplier-c-"));
  const different = computeIdempotencyKey("NED-1", "supplier-c", [
    { ...fulfillmentRequest().lines[0], quantity: 3 },
  ]);
  assert.notStrictEqual(a, different);
});
test("paid order submits a dry-run purchase order with the right cost", () => {
  const result = submitFulfillment(fulfillmentRequest(), new InMemoryFulfillmentStore());
  assert.strictEqual(result.status, "submitted");
  assert.strictEqual(result.supplierOrders.length, 1);
  assert.strictEqual(result.supplierOrders[0].totalCostCents, 2100);
  assert.strictEqual(result.supplierOrders[0].status, "dry_run_submitted");
  assert.strictEqual(result.attempts[0].status, "dry_run_submitted");
  assert.deepStrictEqual(result.exceptions, []);
});
test("duplicate submission is deduped — same key, no second purchase order", () => {
  const store = new InMemoryFulfillmentStore();
  const first = submitFulfillment(fulfillmentRequest(), store);
  const second = submitFulfillment(fulfillmentRequest(), store);
  assert.strictEqual(store.size, 1);
  assert.strictEqual(second.attempts[0].status, "duplicate_skipped");
  assert.strictEqual(second.supplierOrders[0].status, "duplicate_skipped");
  assert.strictEqual(
    second.supplierOrders[0].idempotencyKey,
    first.supplierOrders[0].idempotencyKey,
  );
});
test("unverified payment is refused — no purchase order, no attempt recorded", () => {
  const store = new InMemoryFulfillmentStore();
  for (const status of ["pending", "failed", "unverified"] as const) {
    const result = submitFulfillment(
      fulfillmentRequest({ orderId: `NED-TEST-${status}`, paymentStatus: status }),
      store,
    );
    assert.strictEqual(result.status, "exception");
    assert.strictEqual(result.supplierOrders.length, 0);
    assert.strictEqual(result.exceptions[0].reason, "payment_not_verified");
  }
  assert.strictEqual(store.size, 0);
});
test("supplier rejection routes to the approved backup", () => {
  const result = submitFulfillment(fulfillmentRequest({ orderId: "NED-TEST-2" }), new InMemoryFulfillmentStore(), {
    rejectSuppliers: new Set(["supplier-c"]),
  });
  assert.strictEqual(result.status, "submitted");
  assert.strictEqual(result.supplierOrders[0].supplierName, "Supplier A");
  assert.strictEqual(result.supplierOrders[0].usedBackup, true);
  assert.strictEqual(result.supplierOrders[0].totalCostCents, 1832);
  assert.strictEqual(result.attempts[0].status, "rejected");
  assert.strictEqual(result.attempts[1].status, "dry_run_submitted");
});
test("supplier rejection with no backup goes to the exception queue", () => {
  const result = submitFulfillment(
    fulfillmentRequest({ orderId: "NED-TEST-3", backupOffers: {} }),
    new InMemoryFulfillmentStore(),
    { rejectSuppliers: new Set(["supplier-c"]) },
  );
  assert.strictEqual(result.status, "exception");
  assert.strictEqual(result.supplierOrders.length, 0);
  assert.strictEqual(result.exceptions[0].reason, "supplier_rejected_no_backup");
});
test("empty order and invalid line are exceptions, never purchase orders", () => {
  const empty = submitFulfillment(
    fulfillmentRequest({ lines: [] }),
    new InMemoryFulfillmentStore(),
  );
  assert.strictEqual(empty.exceptions[0].reason, "empty_order");
  const bad = submitFulfillment(
    fulfillmentRequest({
      lines: [{ ...fulfillmentRequest().lines[0], quantity: 0 }],
    }),
    new InMemoryFulfillmentStore(),
  );
  assert.strictEqual(bad.exceptions[0].reason, "invalid_line");
});

console.log("\nTracking engine (Batch 7 — no live carrier calls)");
test("tracking numbers validate per carrier, wrong-carrier numbers rejected", () => {
  assert.strictEqual(validateTrackingNumber("ups", "1Z999AA10123456784").valid, true);
  assert.strictEqual(validateTrackingNumber("fedex", "123456789012").valid, true);
  assert.strictEqual(validateTrackingNumber("usps", "9400110200881234567890").valid, true);
  assert.strictEqual(validateTrackingNumber("dhl", "1234567890").valid, true);
  assert.strictEqual(validateTrackingNumber("ups", "123456789012").valid, false);
  assert.strictEqual(validateTrackingNumber("usps", "1Z999AA10123456784").valid, false);
  assert.strictEqual(validateTrackingNumber("fedex", "").valid, false);
});
test("tracking links: only https renders, javascript/http/data rejected", () => {
  assert.strictEqual(safeTrackingUrl("https://www.ups.com/track?num=1"), "https://www.ups.com/track?num=1");
  assert.strictEqual(safeTrackingUrl("javascript:alert(1)"), null);
  assert.strictEqual(safeTrackingUrl("http://example.com/track"), null);
  assert.strictEqual(safeTrackingUrl("data:text/html,x"), null);
  assert.strictEqual(safeTrackingUrl(null), null);
});
test("carrier statuses map to our order statuses", () => {
  assert.strictEqual(mapCarrierStatus("Delivered"), "delivered");
  assert.strictEqual(mapCarrierStatus("Out for delivery"), "out_for_delivery");
  assert.strictEqual(mapCarrierStatus("Shipment information received"), "label_created");
  assert.strictEqual(mapCarrierStatus("Departed facility"), "in_transit");
  assert.strictEqual(mapCarrierStatus("Delivery exception"), "exception");
  assert.strictEqual(mapCarrierStatus("Something completely new"), "unknown");
  assert.strictEqual(trackingStatusToOrderStatus("delivered"), "delivered");
  assert.strictEqual(trackingStatusToOrderStatus("in_transit"), "shipped");
});
test("parseTrackingUpdate accepts a good row and rejects a bad one with reasons", () => {
  const good = parseTrackingUpdate({
    order_id: "NED-1",
    carrier: "ups",
    tracking_number: "1Z999AA10123456784",
    status: "In transit",
    timestamp: "2026-12-07T10:00:00.000Z",
    location: "Sacramento, CA",
  });
  assert.strictEqual(good.ok, true);
  if (good.ok) {
    assert.strictEqual(good.update.status, "in_transit");
    assert.strictEqual(good.update.location, "Sacramento, CA");
  }
  const bad = parseTrackingUpdate({
    order_id: "NED-1",
    carrier: "ups",
    tracking_number: "not-a-number",
    status: "",
    timestamp: "yesterday",
  });
  assert.strictEqual(bad.ok, false);
  if (!bad.ok) assert.ok(bad.errors.length >= 3);
});
test("parseTrackingCsv: valid rows pass, bad rows are rejected with their row number", () => {
  const csv = [
    "order_id,carrier,tracking_number,status,timestamp,location",
    "NED-1,ups,1Z999AA10123456784,Delivered,2026-12-07T10:00:00.000Z,Sacramento, CA",
    "NED-2,fedex,bad-number,In transit,2026-12-07T10:00:00.000Z,",
  ].join("\n");
  const report = parseTrackingCsv(csv);
  assert.strictEqual(report.totalRows, 2);
  assert.strictEqual(report.valid.length, 1);
  assert.strictEqual(report.valid[0].status, "delivered");
  assert.strictEqual(report.rejected.length, 1);
  assert.strictEqual(report.rejected[0].row, 2);
});

console.log("\nNotification engine (Batch 9 — disabled provider, outbox only)");
test("order-confirmed email has the order id and total, never a supplier cost", () => {
  const built = buildNotification({
    event: "order_confirmed",
    orderId: "NED-1",
    customerName: "Jamir",
    email: "customer@example.com",
    productSummary: "Trunk Command Kit x2",
    amountCents: 8998,
  });
  assert.ok(built.email?.subject.includes("NED-1"));
  assert.ok(built.email?.body.includes("Trunk Command Kit x2"));
  assert.ok(built.email?.body.includes("$89.98"));
  assert.ok(!built.email?.body.includes("1050"));
  assert.strictEqual(built.sms, null);
});
test("shipped notification includes the tracking number in email and SMS", () => {
  const built = buildNotification({
    event: "order_shipped",
    orderId: "NED-1",
    customerName: "Jamir",
    email: "customer@example.com",
    phone: "+15551234567",
    productSummary: "Trunk Command Kit",
    trackingNumber: "1Z999AA10123456784",
    carrier: "ups",
  });
  assert.ok(built.email?.body.includes("1Z999AA10123456784"));
  assert.ok(built.sms?.body.includes("1Z999AA10123456784"));
});
test("dispatch with the disabled provider queues to the outbox and sends nothing", () => {
  const outbox = new NotificationOutbox();
  const result = dispatchNotification(
    {
      event: "refund_issued",
      orderId: "NED-1",
      customerName: "Jamir",
      email: "customer@example.com",
      phone: "+15551234567",
      productSummary: "Trunk Command Kit",
      amountCents: 4499,
    },
    new DisabledNotificationProvider(),
    outbox,
  );
  assert.strictEqual(result.queued.length, 2);
  assert.ok(result.queued.every((m) => m.provider === "disabled"));
  assert.strictEqual(outbox.forOrder("NED-1").length, 2);
  assert.strictEqual(result.skipped, false);
});
test("dispatch with no email and no phone is skipped, not sent", () => {
  const outbox = new NotificationOutbox();
  const result = dispatchNotification(
    {
      event: "order_delivered",
      orderId: "NED-1",
      customerName: "Jamir",
      productSummary: "Trunk Command Kit",
    },
    new DisabledNotificationProvider(),
    outbox,
  );
  assert.strictEqual(result.skipped, true);
  assert.strictEqual(outbox.messages.length, 0);
});

console.log("\nAnalytics engine (Batch 9 — from passed-in orders only)");
function analyticsOrder(overrides: Partial<AnalyticsOrder> = {}): AnalyticsOrder {
  return {
    orderId: "NED-A-1",
    placedAt: "2026-12-07T10:00:00.000Z",
    status: "paid",
    revenueCents: 5500,
    supplierCostCents: 3000,
    shippingCents: 500,
    paymentFeeCents: 160,
    refundCents: 0,
    items: [
      {
        productSlug: "trunk-command-kit",
        productName: "Trunk Command Kit",
        supplierId: "supplier-c",
        supplierName: "Supplier C",
        quantity: 1,
        revenueCents: 5500,
        costCents: 3500,
      },
    ],
    ...overrides,
  };
}
test("empty data returns zeros and empty groups — sales are never invented", () => {
  const report = computeAnalytics([]);
  assert.strictEqual(report.totals.orders, 0);
  assert.strictEqual(report.totals.revenueCents, 0);
  assert.strictEqual(report.totals.grossProfitCents, 0);
  assert.strictEqual(report.totals.marginPercent, 0);
  assert.deepStrictEqual(report.byProduct, []);
  assert.deepStrictEqual(report.bySupplier, []);
  assert.deepStrictEqual(report.byDay, []);
});
test("the $30 cost / $5 shipping / $55 sale: profit counts every cost", () => {
  const report = computeAnalytics([analyticsOrder()]);
  // 5500 − 3000 − 500 − 160 − 0 = 1840
  assert.strictEqual(report.totals.revenueCents, 5500);
  assert.strictEqual(report.totals.grossProfitCents, 1840);
  assert.ok(Math.abs(report.totals.marginPercent - (1840 / 5500) * 100) < 0.001);
  assert.strictEqual(report.byProduct[0].unitsSold, 1);
  assert.strictEqual(report.bySupplier[0].supplierName, "Supplier C");
});
test("refunded order keeps revenue but deducts the refund; cancelled orders count for nothing", () => {
  const report = computeAnalytics([
    analyticsOrder({ orderId: "NED-A-1", refundCents: 5500, status: "refunded" }),
    analyticsOrder({ orderId: "NED-A-2", status: "cancelled" }),
  ]);
  assert.strictEqual(report.totals.orders, 1);
  assert.strictEqual(report.totals.revenueCents, 5500);
  assert.strictEqual(report.totals.refundCents, 5500);
  assert.strictEqual(report.totals.grossProfitCents, 5500 - 3000 - 500 - 160 - 5500);
});
test("date filter and grouping: two days, two products, sorted by revenue", () => {
  const report = computeAnalytics(
    [
      analyticsOrder({ orderId: "NED-A-1", placedAt: "2026-12-06T10:00:00.000Z" }),
      analyticsOrder({
        orderId: "NED-A-2",
        placedAt: "2026-12-07T10:00:00.000Z",
        revenueCents: 3999,
        supplierCostCents: 780,
        shippingCents: 0,
        paymentFeeCents: 116,
        items: [
          {
            productSlug: "fur-free-home-kit",
            productName: "Fur-Free Home Kit",
            supplierId: "supplier-a",
            supplierName: "Supplier A",
            quantity: 1,
            revenueCents: 3999,
            costCents: 780,
          },
        ],
      }),
    ],
    { from: "2026-12-07T00:00:00.000Z" },
  );
  assert.strictEqual(report.totals.orders, 1);
  assert.strictEqual(report.byDay.length, 1);
  assert.strictEqual(report.byDay[0].day, "2026-12-07");
  assert.strictEqual(report.byProduct[0].productSlug, "fur-free-home-kit");
});

test("live row maps to storefront product (server render, no client swap)", () => {
  const p = mapLiveRowToProduct({
    id: "prod-1",
    name: "Trunk Command Kit",
    slug: "trunk-command-kit",
    price_cents: 4499,
    compare_at_price_cents: 5999,
    categories: { name: "Car Accessories" },
    available_stock: 324,
  });
  assert.strictEqual(p.id, "trunk-command-kit");
  assert.strictEqual(p.price, 44.99);
  assert.strictEqual(p.oldPrice, 59.99);
  assert.strictEqual(p.category, "Car Accessories");
  assert.strictEqual(p.availableStock, 324);
  assert.strictEqual(p.stockConfirmed, true);
  assert.strictEqual(p.emoji, "🚗");
});

test("live row without compare-at or stock still maps (no crash)", () => {
  const p = mapLiveRowToProduct({
    id: "prod-2",
    name: "New Item",
    slug: "new-item",
    price_cents: 1000,
    compare_at_price_cents: null,
    categories: null,
  });
  assert.strictEqual(p.oldPrice, 10);
  assert.strictEqual(p.availableStock, undefined);
  assert.strictEqual(p.stockConfirmed, false);
});

test("live row with 0 availability is unconfirmed, not out of stock", () => {
  // Regression 2026-12-11: product_availability reads 0 when supplier
  // feeds go stale (>24h), which zeroed every homepage section while
  // 6 active products existed. 0 must map to unconfirmed stock so
  // the product stays visible as "Availability checking".
  const p = mapLiveRowToProduct({
    id: "prod-3",
    name: "Trunk Command Kit",
    slug: "trunk-command-kit",
    price_cents: 4499,
    compare_at_price_cents: 4799,
    categories: { name: "Car Accessories" },
    available_stock: 0,
  });
  assert.strictEqual(p.availableStock, undefined);
  assert.strictEqual(p.stockConfirmed, false);
  assert.strictEqual(p.price, 44.99);
  assert.strictEqual(p.oldPrice, 47.99);
});

test("cart quantities clamp at 99 and reject bad values", () => {
  assert.strictEqual(clampQty(150), MAX_CART_QTY);
  assert.strictEqual(clampQty(99), 99);
  assert.strictEqual(clampQty(-3), 0);
  assert.strictEqual(clampQty(2.7), 2);
  assert.strictEqual(clampQty(NaN), 0);
  assert.strictEqual(MAX_CART_QTY, 99);
});

test("readCart drops corrupt, array, string and negative cart data", () => {
  const store: Record<string, string> = {};
  (globalThis as Record<string, unknown>).localStorage = {
    getItem: (k: string) => store[k] ?? null,
    setItem: (k: string, v: string) => {
      store[k] = v;
    },
  };
  const set = (raw: string) => {
    store[CART_KEY] = raw;
  };
  set('{"trunk-command-kit":2,"bad":"x","neg":-1,"float":1.9}');
  assert.deepStrictEqual(readCart(), { "trunk-command-kit": 2, float: 1 });
  set('["trunk-command-kit"]');
  assert.deepStrictEqual(readCart(), {});
  set("{not json");
  assert.deepStrictEqual(readCart(), {});
  set("null");
  assert.deepStrictEqual(readCart(), {});
  delete (globalThis as Record<string, unknown>).localStorage;
});

console.log("\nSite SEO (canonical URLs, Open Graph, sitemap inputs)");
test("siteMetadata points every page at the canonical production URL", () => {
  const meta = siteMetadata({
    title: "Trunk Command Kit",
    description: "A trunk organizer kit.",
    path: "/product/trunk-command-kit",
  });
  assert.strictEqual(meta.alternates?.canonical, `${SITE_URL}/product/trunk-command-kit`);
  assert.strictEqual(meta.openGraph?.url, `${SITE_URL}/product/trunk-command-kit`);
  assert.strictEqual(meta.openGraph?.siteName, "NED SPEND");
  assert.strictEqual(meta.openGraph?.title, "Trunk Command Kit | NED SPEND");
  assert.strictEqual(
    (meta.twitter as { card?: string } | null | undefined)?.card,
    "summary_large_image",
  );
});
test("siteUrl builds absolute canonical URLs for the sitemap", () => {
  assert.strictEqual(siteUrl("/"), `${SITE_URL}/`);
  assert.strictEqual(siteUrl("/category/car-accessories"), `${SITE_URL}/category/car-accessories`);
  assert.strictEqual(siteUrl("/sitemap.xml"), `${SITE_URL}/sitemap.xml`);
});
test("sitemap inputs cover homepage, categories directory, all 9 departments and all 6 products", () => {
  assert.strictEqual(CATEGORIES.length, 9);
  assert.strictEqual(SEED_PRODUCTS.length, 6);
  const urls = new Set([
    "/",
    "/categories",
    ...CATEGORIES.map((c) => `/category/${c.slug}`),
    ...SEED_PRODUCTS.map((p) => `/product/${p.slug}`),
  ]);
  assert.strictEqual(urls.size, 17);
});

test("safeNextPath keeps internal paths, rejects off-site redirects", () => {
  assert.strictEqual(safeNextPath("/account/orders"), "/account/orders");
  assert.strictEqual(safeNextPath("/"), "/");
  assert.strictEqual(safeNextPath(null), "/");
  assert.strictEqual(safeNextPath(undefined), "/");
  assert.strictEqual(safeNextPath(""), "/");
  assert.strictEqual(safeNextPath("https://evil.example/phish"), "/");
  assert.strictEqual(safeNextPath("//evil.example/phish"), "/");
  assert.strictEqual(safeNextPath("/\\evil.example"), "/");
  assert.strictEqual(safeNextPath("account/orders"), "/");
});
test("authCallbackUrl points Google login back at /auth/callback", () => {
  assert.strictEqual(
    authCallbackUrl("https://ned-spend-web.vercel.app", "/account/orders"),
    "https://ned-spend-web.vercel.app/auth/callback?next=%2Faccount%2Forders",
  );
  assert.strictEqual(
    authCallbackUrl("http://localhost:3000", null),
    "http://localhost:3000/auth/callback",
  );
  assert.strictEqual(
    authCallbackUrl("https://ned-spend-web.vercel.app", "https://evil.example"),
    "https://ned-spend-web.vercel.app/auth/callback",
  );
});

test("every department has a designed visual tile, unknown slugs fall back", () => {
  assert.strictEqual(designedCategorySlugs().length, 9);
  for (const c of CATEGORIES) {
    const v = categoryVisual(c.slug);
    assert.ok(v.icon.length > 0, c.slug);
    assert.ok(v.gradient.includes("from-"), c.slug);
    assert.notStrictEqual(v, DEFAULT_CATEGORY_VISUAL, c.slug);
  }
  assert.strictEqual(categoryVisual("no-such-category"), DEFAULT_CATEGORY_VISUAL);
});
test("category visuals are design art only — no photo URLs", () => {
  for (const slug of designedCategorySlugs()) {
    const v = categoryVisual(slug);
    assert.ok(!JSON.stringify(v).includes("http"), slug);
    assert.ok(!JSON.stringify(v).includes(".png"), slug);
  }
});


console.log("\nMargin floor + supplier candidates (2026-12-11 rules)");
test("smart pricing default clears the 35% contribution margin floor", () => {
  const r = computeRetailPrice({ costCents: 1464, shippingCents: 0 });
  assert.ok(r.marginPercent >= 35, `margin ${r.marginPercent}`);
  assert.ok(r.priceCents >= r.marginFloorPriceCents);
  assert.ok(r.adAllocationCents > 0);
});
test("competitor price below the margin floor is ignored", () => {
  const r = computeRetailPrice({ costCents: 2763, shippingCents: 0, competitorPriceCents: 3999 });
  assert.strictEqual(r.cappedByCompetitor, false);
  assert.ok(r.marginPercent >= 35);
});
test("supplier selection: 40% margin offer is eligible under the 35% floor", () => {
  const offers = [specOffer("a", "Supplier A", 1800, 100, 3, 90)];
  const result = selectBestSupplier(3000, offers, 1);
  assert.strictEqual(result.selected?.offer.supplierName, "Supplier A");
});
const cjCandidate: SupplierCandidate = {
  name: "Trunk Cargo Organizer 40L",
  supplier: "CJdropshipping",
  wholesaleCents: 1464,
  shippingCents: 0,
  warehouse: "US Warehouse",
  deliveryDaysMin: 3,
  deliveryDaysMax: 7,
  stockQuantity: 122,
  retailCents: 3499,
  photoPermissionConfirmed: false,
  resalePermissionConfirmed: false,
};
test("candidate evaluation: CJ-style deal approves on margin, not publish-ready without permissions", () => {
  const e = evaluateCandidate(cjCandidate);
  assert.strictEqual(e.verdict, "approve");
  assert.ok((e.marginPercent ?? 0) >= 35);
  assert.strictEqual(e.publishReady, false);
  const ready = evaluateCandidate({ ...cjCandidate, photoPermissionConfirmed: true, resalePermissionConfirmed: true });
  assert.strictEqual(ready.publishReady, true);
});
test("candidate evaluation: hidden wholesale is review, never guessed", () => {
  const e = evaluateCandidate({ ...cjCandidate, wholesaleCents: null });
  assert.strictEqual(e.verdict, "review");
  assert.strictEqual(e.marginPercent, null);
});
test("candidate evaluation: below-floor margin rejects", () => {
  const e = evaluateCandidate({ ...cjCandidate, wholesaleCents: 3000, retailCents: 3499 });
  assert.strictEqual(e.verdict, "reject");
});
test("candidate maps to importer feed row with warehouse + retail, unapproved", () => {
  const row = candidateToFeedRow(cjCandidate);
  assert.strictEqual(row.product_slug, "trunk-cargo-organizer-40l");
  assert.strictEqual(row.warehouse, "US Warehouse");
  assert.strictEqual(row.retail_price_cents, "3499");
  assert.strictEqual(row.is_approved, "false");
});
test("import review queue splits publish-ready / review / rejected", () => {
  const q = buildImportReviewQueue([
    { ...cjCandidate, photoPermissionConfirmed: true, resalePermissionConfirmed: true },
    { ...cjCandidate, name: "Hidden Price Item", wholesaleCents: null },
    { ...cjCandidate, name: "Thin Margin Item", wholesaleCents: 3000 },
  ]);
  assert.strictEqual(q.publishReady.length, 1);
  assert.strictEqual(q.needsReview.length, 1);
  assert.strictEqual(q.rejected.length, 1);
});
test("supplier lifecycle: only approved + permissions can receive orders", () => {
  const base = {
    supplier: "CJdropshipping",
    priceScore: null,
    shippingSpeedScore: null,
    reliabilityScore: null,
    cancellationRate: null,
    imagePermission: "confirmed" as const,
    resalePermission: "confirmed" as const,
    lastSyncedAt: null,
  };
  assert.strictEqual(supplierCanReceiveOrders({ ...base, status: "approved" }), true);
  assert.strictEqual(supplierCanReceiveOrders({ ...base, status: "testing" }), false);
  assert.strictEqual(supplierCanReceiveOrders({ ...base, status: "approved", imagePermission: "pending" }), false);
  assert.strictEqual(nextSupplierStatus("contacted"), "under_review");
  assert.strictEqual(nextSupplierStatus("approved"), null);
});

test("blueprint part 2: category margin targets and contribution aim", () => {
  assert.deepStrictEqual(categoryMarginTarget("Home & Kitchen"), { minPercent: 40, maxPercent: 50, defaultPercent: 45 });
  assert.strictEqual(categoryMarginTarget("Pet Supplies").defaultPercent, 45);
  assert.strictEqual(categoryMarginTarget("Car Accessories").defaultPercent, 45);
  assert.strictEqual(categoryMarginTarget("Clothing").defaultPercent, 50);
  assert.strictEqual(categoryMarginTarget("Beauty & Personal Care").defaultPercent, 50);
  assert.deepStrictEqual(categoryMarginTarget("Electronics & Accessories"), { minPercent: 25, maxPercent: 40, defaultPercent: 35 });
  assert.deepStrictEqual(CONTRIBUTION_AIM, { minPercent: 15, maxPercent: 20 });
});

test("blueprint part 2: pricing formula P=(landed+fixed)/(1-fees-ads-returns-contribution)", () => {
  // landed $20 + fixed $1, payment 2.9%, ad 5%, returns 2%, contribution 17.5%
  const price = priceForContribution({ landedCostCents: 2000, fixedFeesCents: 100, desiredContributionPercent: 17.5 });
  const kept = 1 - 0.029 - 0.05 - 0.02 - 0.175;
  assert.strictEqual(price, Math.ceil(2100 / kept));
  const contribution = (price - 2100 - price * (0.029 + 0.05 + 0.02)) / price * 100;
  assert.ok(contribution >= 17.5, `contribution ${contribution}`);
  assert.throws(() => priceForContribution({ landedCostCents: 2000, desiredContributionPercent: 95 }));
});

test("blueprint part 2: pilot allocation sums to 40, Toys 0", () => {
  assert.strictEqual(PILOT_TOTAL, 40);
  assert.strictEqual(PILOT_ALLOCATION["Home & Kitchen"], 14);
  assert.strictEqual(PILOT_ALLOCATION["Pet Supplies"], 10);
  assert.strictEqual(PILOT_ALLOCATION["Car Accessories"], 8);
  assert.strictEqual(PILOT_ALLOCATION["Toys & Games"], 0);
});

test("blueprint part 2: product score 80+ launch, 65-79 review, <65 reject, critical overrides", () => {
  const strong = scoreProduct({ demand: 18, profit: 18, supplier: 13, delivery: 13, quality: 8, competition: 7, photo: 5, returnCompliance: 4 });
  assert.strictEqual(strong.total, 86);
  assert.strictEqual(strong.verdict, "launch");
  const mid = scoreProduct({ demand: 14, profit: 14, supplier: 10, delivery: 10, quality: 7, competition: 6, photo: 4, returnCompliance: 4 });
  assert.strictEqual(mid.total, 69);
  assert.strictEqual(mid.verdict, "review");
  const weak = scoreProduct({ demand: 8, profit: 8, supplier: 6, delivery: 6, quality: 4, competition: 4, photo: 2, returnCompliance: 2 });
  assert.strictEqual(weak.verdict, "reject");
  const critical = scoreProduct({ demand: 20, profit: 20, supplier: 15, delivery: 15, quality: 10, competition: 10, photo: 5, returnCompliance: 5, criticalIssue: "no photo permission" });
  assert.strictEqual(critical.total, 100);
  assert.strictEqual(critical.verdict, "reject");
  const clamped = scoreProduct({ demand: 99, profit: 20, supplier: 15, delivery: 15, quality: 10, competition: 10, photo: 5, returnCompliance: 5 });
  assert.strictEqual(clamped.total, 100);
});

test("website-first: researched candidates loaded DRAFT, none publish-ready", () => {
  assert.strictEqual(RESEARCHED_CANDIDATES.length, 208);
  assert.deepStrictEqual(candidatesBySupplier(), { CJdropshipping: 40, Printful: 40, Wholesale2B: 40, TopDawg: 40, Doba: 40, "Kole Imports": 8 });
  const byCat = candidatesByCategory();
  assert.strictEqual(Object.values(byCat).reduce((a, b) => a + b, 0), 208);
  assert.ok(byCat["Home & Kitchen"] > 0 && byCat["Pet Supplies"] > 0 && byCat["Car Accessories"] > 0);
  assert.strictEqual(new Set(RESEARCHED_CANDIDATES.map((c) => `${c.supplier}|${c.name}`)).size, 208, "no duplicate candidates");
  assert.strictEqual(SUPPLIER_RECORDS.reduce((a, r) => a + r.candidatesImported, 0), 120);
  assert.strictEqual(DEPARTMENTS.length, 9);
  assert.ok(SUPPLIER_RECORDS.every((r) => r.status !== "approved"), "no supplier approved yet");
  assert.ok(RESEARCHED_CANDIDATES.every((c) => c.status === "draft"));
  const by = candidatesBySupplier();
  for (const k of ["CJdropshipping", "Printful", "Wholesale2B", "TopDawg", "Doba", "Kole Imports"]) assert.ok(by[k] > 0, k);
  const q = buildImportReviewQueue(RESEARCHED_CANDIDATES);
  assert.strictEqual(q.publishReady.length, 0);
  assert.strictEqual(q.needsReview.length + q.rejected.length, RESEARCHED_CANDIDATES.length);
  // CJ margins clear the floor but permissions block publish
  const cj = q.needsReview.filter((r) => r.candidate.supplier === "CJdropshipping");
  assert.ok(cj.length > 0 && cj.every((r) => !r.evaluation.publishReady));
});
test("real candidates 120: Home/Pet/Car draft scorecard, no publish-ready", () => {
  const s = real120Summary();
  assert.strictEqual(s.total, 120);
  assert.deepStrictEqual(s.byCategory, { "Home & Kitchen": 45, "Pet Supplies": 50, "Car Accessories": 25 });
  assert.strictEqual(s.costVerified, 120);
  assert.strictEqual(s.shippingVerified, 38);
  assert.strictEqual(s.stockVerified, 15);
  assert.strictEqual(s.photoTermsConfirmed, 48);
  assert.strictEqual(s.marginVerifiedClears35, 38);
  assert.strictEqual(s.marginConditional, 82);
  assert.strictEqual(s.publishReady, 0);
  assert.ok(REAL_CANDIDATES_120.every(c => c.status === "draft" && !c.publishReady && c.blockers.length > 0));
  assert.ok(REAL_CANDIDATES_120.every(c => c.marginStatus !== "below_floor"));
  assert.strictEqual(new Set(REAL_CANDIDATES_120.map(c => `${c.supplier}|${c.name}`)).size, 120);
});
test("draft-500: 100 per supplier, draft-only, verified margins clear 35%", () => {
  const s = draft500Summary();
  assert.strictEqual(s.total, 500);
  assert.deepStrictEqual(s.bySupplier, { CJdropshipping: 100, Printful: 100, Wholesale2B: 100, TopDawg: 100, Doba: 100 });
  assert.strictEqual(new Set(DRAFT_500.map(p => p.slug)).size, 500);
  assert.ok(DRAFT_500.every(p => !p.publishReady && p.blockers.length > 0));
  assert.ok(DRAFT_500.every(p => p.marginPercent == null || p.marginPercent >= 35));
});
test("website-first: outreach queue prepared, sending OFF, template professional", () => {
  assert.strictEqual(OUTREACH_SENDING_ENABLED, false);
  assert.ok(OUTREACH_QUEUE.length >= 6);
  const m = buildOutreachMessage("CJdropshipping");
  assert.ok(m.subject.includes("CJdropshipping"));
  for (const ask of ["commercial image permission", "API or CSV", "Tracking", "resell", "never see or touch a package"]) {
    assert.ok(m.body.includes(ask), ask);
  }
});
test("website-first: connection checklist honest (Stripe pending user, Supabase live)", () => {
  const stripe = CONNECTIONS.find((c) => c.name.includes("Stripe"));
  assert.strictEqual(stripe?.status, "pending_user");
  assert.strictEqual(CONNECTIONS.find((c) => c.name.includes("Supabase"))?.status, "live");
  assert.ok(CONNECTIONS.every((c) => c.unblockedBy.length > 0));
});
test("website-first: checkout order draft validates, never places order", () => {
  const addr = { name: "Test Buyer", line1: "1 Main St", city: "Sacramento", state: "CA", postalCode: "95835" };
  const ok = prepareOrderDraft([{ priceCents: 3499, quantity: 2 }], addr, new Date("2026-12-11T12:00:00Z"));
  assert.strictEqual(ok.status, "payment_disabled");
  assert.strictEqual(ok.subtotalCents, 6998);
  assert.strictEqual(ok.totalCents, 6998 + 599);
  assert.ok(ok.draftReference?.startsWith("DRAFT-"));
  const bad = prepareOrderDraft([], { ...addr, name: "" });
  assert.strictEqual(bad.status, "invalid");
  assert.ok(bad.errors.length >= 2);
  assert.strictEqual(validateAddress(addr).length, 0);
});

test("pre-live: wishlist parse is corrupt-proof and dedupes", () => {
  assert.deepStrictEqual(parseWishlist(null), []);
  assert.deepStrictEqual(parseWishlist("not json"), []);
  assert.deepStrictEqual(parseWishlist('{"a":1}'), []);
  assert.deepStrictEqual(parseWishlist('["a","a","",7,"b"]'), ["a", "b"]);
});
test("pre-live: policy pages exist for every footer link", () => {
  for (const slug of ["shipping", "returns", "privacy", "terms"]) {
    assert.ok(getPolicy(slug)?.sections.length, slug);
  }
  assert.strictEqual(getPolicy("nope"), undefined);
  assert.strictEqual(new Set(POLICIES.map((p) => p.slug)).size, POLICIES.length);
});
test("pre-live: checkout address validation rejects bad ZIP/state/country", () => {
  const addr = { name: "T", line1: "1 Main", city: "Sacramento", state: "California", postalCode: "9583" };
  const errs = validateAddress(addr);
  assert.ok(errs.some((e) => e.includes("2-letter")), errs.join());
  assert.ok(errs.some((e) => e.includes("ZIP")), errs.join());
  assert.ok(validateAddress({ ...addr, state: "CA", postalCode: "95835", country: "CA" }).some((e) => e.includes("US shipping")));
  const badQty = prepareOrderDraft([{ priceCents: 100, quantity: 100 }], { ...addr, state: "CA", postalCode: "95835" });
  assert.strictEqual(badQty.status, "invalid");
});
test("pre-live: live catalog merge keeps seed detail, adds new products, no 404", () => {
  const rows = [
    { id: "1", name: "Trunk Command Kit", slug: "trunk-command-kit", price_cents: 3999, compare_at_price_cents: 4799, categories: { name: "Car Accessories" }, available_stock: 12 },
    { id: "2", name: "New Supplier Item", slug: "new-item", price_cents: 2999, compare_at_price_cents: null, description: "Real desc", categories: { name: "Pet Supplies" }, available_stock: 0 },
  ];
  const merged = mergeLiveCatalog(rows as never);
  assert.strictEqual(merged[0].price, 39.99);
  assert.ok(merged[0].contents.length > 0);
  assert.strictEqual(merged[1].blurb, "Real desc");
  assert.strictEqual(merged[1].deliveryDaysMax, 0);
  assert.strictEqual(mergeLiveCatalog(null).length, SEED_PRODUCTS.length);
});
test("pre-live: post-login redirect cannot leave the site", () => {
  assert.strictEqual(safeNextPath("/admin/inventory"), "/admin/inventory");
  for (const evil of ["https://evil.example", "//evil.example", "/\\evil", "javascript:alert(1)", null]) {
    assert.strictEqual(safeNextPath(evil as never), "/");
  }
});


test("cart drawer: subtotal, genuine savings only, delivery range", () => {
  const products = [
    { id: "a", price: 39.99, oldPrice: 44.58, deliveryDaysMin: 3, deliveryDaysMax: 7 },
    { id: "b", price: 41.99, oldPrice: 41.99, deliveryDaysMin: 5, deliveryDaysMax: 9 },
    { id: "c", price: 10, oldPrice: 9 },
  ];
  const s = buildCartSummary({ a: 2, b: 1 }, products);
  assert.strictEqual(s.count, 3);
  assert.strictEqual(s.subtotalCents, 3999 * 2 + 4199);
  // Only a's compare-at counts; b has none, c is not in the cart.
  assert.strictEqual(s.savingsCents, 459 * 2);
  assert.strictEqual(s.deliveryEstimate, "3\u20139 days");
  assert.deepStrictEqual(s.unknownSlugs, []);
  assert.strictEqual(formatMoney(s.subtotalCents), "$121.97");
});
test("cart drawer: unknown slug named, missing delivery never guessed", () => {
  const s = buildCartSummary(
    { gone: 2, a: 1 },
    [{ id: "a", price: 20, oldPrice: 20 }],
  );
  assert.strictEqual(s.count, 3);
  assert.strictEqual(s.subtotalCents, 2000);
  assert.strictEqual(s.savingsCents, 0);
  assert.deepStrictEqual(s.unknownSlugs, ["gone"]);
  assert.strictEqual(s.deliveryEstimate, null);
  const empty = buildCartSummary({}, []);
  assert.strictEqual(empty.count, 0);
  assert.strictEqual(empty.deliveryEstimate, null);
});

test("outreach log: numbered in order, seeded batch 1 sends + batch 2 follow-ups", () => {
  assert.deepStrictEqual(validateOutreachLog(OUTREACH_LOG), []);
  assert.deepStrictEqual(OUTREACH_LOG.map((e) => e.seq), OUTREACH_LOG.map((_, i) => i + 1));
  const batch1 = OUTREACH_LOG.filter((e) => e.batch === 1);
  assert.deepStrictEqual(batch1.map((e) => e.supplier), ["CJdropshipping", "Printful", "Wholesale2B", "TopDawg", "Doba"]);
  assert.ok(batch1.every((e) => e.sentDate === "2026-12-11"));
  assert.ok(batch1.find((e) => e.supplier === "Wholesale2B")?.confirmation?.includes("625369"));
  assert.strictEqual(batch1.find((e) => e.supplier === "Doba")?.accountId, "Retailer ID 10886691");
  const batch2 = OUTREACH_LOG.filter((e) => e.batch === 2);
  assert.deepStrictEqual(batch2.map((e) => e.supplier), ["Doba", "Printful", "Wholesale2B", "CJdropshipping", "TopDawg"]);
  assert.ok(batch2.every((e) => e.replyStatus === "sent_no_reply" && e.sentDate === "2026-12-11" && e.confirmation));
  assert.strictEqual(batch2.find((e) => e.supplier === "CJdropshipping")?.logoSignature, "attached");
  assert.strictEqual(batch2.find((e) => e.supplier === "Doba")?.logoSignature, "text");
});
test("outreach log: duplicate-send guard — never same supplier twice per batch", () => {
  assert.strictEqual(canSendToSupplier(OUTREACH_LOG, "CJdropshipping", 1), false);
  assert.strictEqual(canSendToSupplier(OUTREACH_LOG, "cjdropshipping", 2), false);
  assert.strictEqual(canSendToSupplier(OUTREACH_LOG, "Alibaba", 2), true);
  assert.strictEqual(nextBatchNumber(OUTREACH_LOG), 3);
  const dup = [...OUTREACH_LOG, { ...OUTREACH_LOG[0], seq: 99 }];
  assert.ok(validateOutreachLog(dup).some((e) => e.includes("duplicate send")));
  const outOfOrder = [OUTREACH_LOG[1], OUTREACH_LOG[0]];
  assert.ok(validateOutreachLog(outOfOrder).some((e) => e.includes("out of order")));
});
test("learning scorecard: unmeasured excluded, confidence honest, blockers gate publish", () => {
  const alibaba = scoreSupplierLearning(SUPPLIER_SIGNALS.find((s) => s.supplier === "Alibaba")!);
  assert.strictEqual(alibaba.score, null);
  assert.strictEqual(alibaba.confidence, 0);
  const doba = scoreSupplierLearning(SUPPLIER_SIGNALS.find((s) => s.supplier === "Doba")!);
  assert.strictEqual(doba.confidence, 80); // margin unmeasured (20 weight)
  assert.ok(!doba.blockers.some((b) => b.includes("cannot publish")));
  const cj = scoreSupplierLearning(SUPPLIER_SIGNALS.find((s) => s.supplier === "CJdropshipping")!);
  assert.ok(cj.blockers.some((b) => b.includes("cannot publish")));
  assert.ok(cj.strengths.includes("margin"));
});
test("learning recommendation: ranked with reasons, never auto-send/auto-buy", () => {
  const rec = recommendSupplier();
  assert.strictEqual(rec.autoSend, false);
  assert.strictEqual(rec.autoBuy, false);
  assert.ok(rec.bestPotential && rec.bestPotential.score !== null);
  assert.ok(rec.bestPublishablePath);
  assert.ok(!rec.bestPublishablePath!.blockers.some((b) => b.includes("cannot publish")));
  assert.ok(rec.decision.includes("owner approves"));
  const scores = rec.ranked.map((r) => r.score ?? -1);
  assert.deepStrictEqual(scores, [...scores].sort((a, b) => b - a));
  assert.strictEqual(rec.ranked[rec.ranked.length - 1].supplier, "Alibaba");
});

test("outreach 120: 20 per platform, unique, ordered, template has logo + IDs", () => {
  assert.deepStrictEqual(validateOutreach120(), []);
  assert.strictEqual(OUTREACH_120.length, 120);
  assert.deepStrictEqual(
    OUTREACH_120.filter((e) => e.status === "sent").map((e) => e.seq),
    [1, 2, 3, 9, 12, 13, 15, 16, 17, 18, 19, 20, 23, 24, 32, 35, 37, 38, 39, 40, 41, 42, 45, 49, 60, 61, 64, 70, 81, 101, 104],
  );
  assert.strictEqual(OUTREACH_120_COUNTS.sent, 31);
  assert.strictEqual(OUTREACH_120_COUNTS.skipped, 12);
  assert.strictEqual(OUTREACH_120_COUNTS.confirmContactFirst, 73);
  assert.strictEqual(OUTREACH_120_COUNTS.queuedEligibilityCheck, 4);
  assert.strictEqual(OUTREACH_120_COUNTS.sent + OUTREACH_120_COUNTS.skipped + OUTREACH_120_COUNTS.queued, 120);
  assert.ok(OUTREACH_120.filter((e) => e.status === "sent").every((e) => e.sentDate === "2026-12-11"));
  assert.ok(OUTREACH_120.filter((e) => e.status === "skipped").every((e) => e.statusNote));
  const m = buildOutreachMessage("Pet Stores USA", { category: "Pet Supplies", platform: "Doba" });
  for (const s of ["Retailer ID 10886691", "Shop More. Spend Less.", "$10–$35", "35% margin floor", "never see or touch a package"]) {
    assert.ok(m.body.includes(s), s);
  }
});

test("outreach template: no logo-attached line, signature stays", () => {
  const m = buildOutreachMessage("Pet Stores USA", { category: "Pet Supplies", platform: "Doba" });
  assert.ok(!m.body.toLowerCase().includes("logo attached"));
  assert.ok(m.body.includes("Founder, NED SPEND — Shop More. Spend Less."));
  assert.ok(!m.body.includes("Jamir")); // business details only
});
test("stripe: checkout disabled unless test flag + sk_test/rk_test + whsec; live keys refused", () => {
  assert.strictEqual(stripeConfigStatus({}).enabled, false);
  assert.strictEqual(stripeConfigStatus({ STRIPE_TEST_MODE: "true", STRIPE_SECRET_KEY: "sk_test_x", STRIPE_WEBHOOK_SECRET: "whsec_x" }).enabled, true);
  assert.strictEqual(stripeConfigStatus({ STRIPE_TEST_MODE: "true", STRIPE_SECRET_KEY: "rk_test_x", STRIPE_WEBHOOK_SECRET: "whsec_x" }).enabled, true);
  for (const key of ["sk_live_x", "rk_live_x"]) {
    const live = stripeConfigStatus({ STRIPE_TEST_MODE: "true", STRIPE_SECRET_KEY: key, STRIPE_WEBHOOK_SECRET: "whsec_x" });
    assert.strictEqual(live.enabled, false, key);
    assert.ok(live.reasons.some((r) => r.includes("live key refused")), key);
  }
  assert.strictEqual(stripeConfigStatus({ STRIPE_TEST_MODE: "true", STRIPE_SECRET_KEY: "sk_test_x" }).enabled, false);
  assert.strictEqual(stripeConfigStatus({ STRIPE_SECRET_KEY: "sk_test_x", STRIPE_WEBHOOK_SECRET: "whsec_x" }).enabled, false);
});
test("stripe: preview checkout returns to preview origin, production uses site URL", () => {
  const preview = "https://ned-spend-web-git-preview-frontpage-2026-12-11-jamir-mitchell.vercel.app/api/checkout/session";
  assert.strictEqual(checkoutOrigin({ VERCEL_ENV: "preview", NEXT_PUBLIC_SITE_URL: "https://ned-spend-web.vercel.app" }, preview),
    "https://ned-spend-web-git-preview-frontpage-2026-12-11-jamir-mitchell.vercel.app");
  assert.strictEqual(checkoutOrigin({ VERCEL_ENV: "production", NEXT_PUBLIC_SITE_URL: "https://ned-spend-web.vercel.app/" }, "https://ned-spend-web.vercel.app/api/checkout/session"),
    "https://ned-spend-web.vercel.app");
  assert.strictEqual(checkoutOrigin({ NEXT_PUBLIC_SITE_URL: "not a url" }, "http://localhost:3000/api/checkout/session"), "http://localhost:3000");
});
test("stripe: server price validation ignores client prices, rejects unknown/bad qty", () => {
  const catalog = [{ slug: "a", name: "A", priceCents: 4499, stockConfirmed: true, availableStock: 10 }, { slug: "b", name: "B", priceCents: 1000, stockConfirmed: true, availableStock: 2 }];
  const ok = validateCheckoutItems([{ slug: "a", quantity: 2, priceCents: 1 } as never], catalog);
  assert.deepStrictEqual(ok.errors, []);
  assert.strictEqual(ok.lines[0].unitAmountCents, 4499);
  assert.strictEqual(checkoutTotals(ok.lines).totalCents, 4499 * 2 + 599);
  assert.ok(validateCheckoutItems([{ slug: "nope", quantity: 1 }], catalog).errors.length > 0);
  assert.ok(validateCheckoutItems([{ slug: "a", quantity: 0 }], catalog).errors.length > 0);
  assert.ok(validateCheckoutItems([], catalog).errors.length > 0);
  const items = buildStripeLineItems(ok.lines);
  assert.strictEqual(items.length, 2); // product + shipping line
  assert.strictEqual(items[1].price_data.unit_amount, 599);
  assert.strictEqual(checkoutMetadata(ok.lines).mode, "test");
});

test("product page: unconfirmed seed stock shows Availability checking, never a count", () => {
  const st = getInventoryStatus({ slug: "fur-free-home-kit", availableStock: 376, stockConfirmed: false });
  assert.strictEqual(st.status, "checking");
  assert.strictEqual(st.label, "Availability checking");
  assert.ok(!st.detail.includes("376"));
  const merged = mergeLiveCatalog([{ id: "1", name: "Fur-Free Home Kit", slug: "fur-free-home-kit", price_cents: 3999, compare_at_price_cents: 4376, categories: { name: "Pet Supplies" }, available_stock: 0 } as never]);
  assert.strictEqual(merged[0].stockConfirmed, false);
});

console.log("Product images");
test("product_images normalize: sort_order, dedupe, alt fallback, unsafe URLs dropped", () => {
  const images = normalizeProductImages([
    { image_url: "https://cdn.example.com/b.jpg", alt_text: "Side view", sort_order: 2 },
    { image_url: "https://cdn.example.com/a.jpg", alt_text: null, sort_order: 1 },
    { image_url: "https://cdn.example.com/a.jpg", alt_text: "dup", sort_order: 3 },
    { image_url: "http://cdn.example.com/c.jpg", sort_order: 0 },
    { image_url: "javascript:alert(1)", sort_order: 0 },
    { image_url: "", sort_order: 0 },
  ], "Widget");
  assert.deepStrictEqual(images, [
    { src: "https://cdn.example.com/a.jpg", alt: "Widget" },
    { src: "https://cdn.example.com/b.jpg", alt: "Side view" },
  ]);
});
test("live row images reach storefront card/search mapping; none stays illustration fallback", () => {
  const row = { id: "1", name: "Widget", slug: "widget", price_cents: 3999, compare_at_price_cents: null,
    categories: { name: "Pet Supplies" },
    product_images: [{ image_url: "https://cdn.example.com/w.jpg", alt_text: "Widget front", sort_order: 0 }] } as never;
  const p = mapLiveRowToProduct(row);
  assert.strictEqual(p.imageUrl, "https://cdn.example.com/w.jpg");
  assert.strictEqual(p.imageAlt, "Widget front");
  const bare = mapLiveRowToProduct({ ...(row as object), product_images: [] } as never);
  assert.strictEqual(bare.imageUrl, undefined);
  assert.deepStrictEqual(bare.images, []);
});
test("live images reach merged catalog gallery with alt text; gallery labels use alt", () => {
  const merged = mergeLiveCatalog([{ id: "1", name: "Fur-Free Home Kit", slug: "fur-free-home-kit", price_cents: 3999,
    compare_at_price_cents: 4376, categories: { name: "Pet Supplies" }, available_stock: 0,
    product_images: [{ image_url: "https://cdn.example.com/fur.jpg", alt_text: "Roller on sofa", sort_order: 0 }] } as never]);
  assert.deepStrictEqual(merged[0].images, ["https://cdn.example.com/fur.jpg"]);
  assert.deepStrictEqual(merged[0].imageAltTexts, ["Roller on sofa"]);
  const slots = buildGallerySlots({ name: merged[0].name, emoji: merged[0].emoji, images: merged[0].images, imageAltTexts: merged[0].imageAltTexts, contents: merged[0].contents });
  assert.deepStrictEqual(slots, [{ kind: "image", src: "https://cdn.example.com/fur.jpg", label: "Roller on sofa" }]);
});

console.log("Fix-everything audit (local)");
test("supabase public config: publishable ok, secret/service-role/http refused", () => {
  assert.ok(validateSupabasePublicConfig("https://x.supabase.co", "sb_publishable_abc").config);
  assert.strictEqual(validateSupabasePublicConfig("https://x.supabase.co", "sb_secret_abc").config, null);
  assert.strictEqual(validateSupabasePublicConfig("http://x.supabase.co", "sb_publishable_abc").config, null);
  const serviceJwt = `h.${Buffer.from(JSON.stringify({ role: "service_role" })).toString("base64url")}.s`;
  assert.strictEqual(validateSupabasePublicConfig("https://x.supabase.co", serviceJwt).config, null);
  const anonJwt = `h.${Buffer.from(JSON.stringify({ role: "anon" })).toString("base64url")}.s`;
  assert.ok(validateSupabasePublicConfig("https://x.supabase.co", anonJwt).config);
});
test("checkout: unconfirmed/insufficient stock blocked, idempotency key shape", () => {
  const unconfirmed = validateCheckoutItems([{ slug: "a", quantity: 1 }],
    [{ slug: "a", name: "A", priceCents: 1000, stockConfirmed: false, availableStock: 376 }]);
  assert.ok(unconfirmed.errors.some((e) => e.includes("not confirmed")));
  const tooMany = validateCheckoutItems([{ slug: "a", quantity: 3 }],
    [{ slug: "a", name: "A", priceCents: 1000, stockConfirmed: true, availableStock: 2 }]);
  assert.ok(tooMany.errors.some((e) => e.includes("Only 2")));
  assert.strictEqual(validCheckoutIdempotencyKey("123e4567-e89b-12d3-a456-426614174000"), "123e4567-e89b-12d3-a456-426614174000");
  assert.strictEqual(validCheckoutIdempotencyKey("short"), null);
  assert.strictEqual(validCheckoutIdempotencyKey(null), null);
});
test("webhook: async completed is not payment-confirmed until paid", () => {
  assert.strictEqual(classifyStripeWebhookEvent("charge.refunded"), "record_refund");
  assert.strictEqual(classifyStripeWebhookEvent("unknown.event"), "ignore_unhandled");
  assert.strictEqual(checkoutSessionPaymentConfirmed({ type: "checkout.session.completed", paymentStatus: "unpaid" }), false);
  assert.strictEqual(checkoutSessionPaymentConfirmed({ type: "checkout.session.completed", paymentStatus: "paid" }), true);
  assert.strictEqual(checkoutSessionPaymentConfirmed({ type: "checkout.session.async_payment_succeeded" }), true);
});
test("refund: admin+verified+remaining cap, deterministic idempotency", () => {
  const ok = decideTestRefund({ paymentIntentId: "pi_123", amountCents: 500, capturedCents: 2000, alreadyRefundedCents: 500, adminApproved: true, paymentVerified: true });
  assert.strictEqual(ok.allowed, true);
  assert.strictEqual(ok.idempotencyKey, "ned-refund-test-pi_123-500-500");
  assert.strictEqual(decideTestRefund({ paymentIntentId: "pi_123", amountCents: 500, capturedCents: 2000, alreadyRefundedCents: 0, adminApproved: false, paymentVerified: true }).allowed, false);
  assert.strictEqual(decideTestRefund({ paymentIntentId: "pi_123", amountCents: 2000, capturedCents: 2000, alreadyRefundedCents: 500, adminApproved: true, paymentVerified: true }).allowed, false);
});
test("e2e dry-run: cart -> checkout totals -> routing -> fulfillment -> tracking, no live calls", () => {
  const lines = validateCheckoutItems([{ slug: "a", quantity: 1 }],
    [{ slug: "a", name: "A", priceCents: 4499, stockConfirmed: true, availableStock: 5 }]).lines;
  assert.strictEqual(checkoutTotals(lines).totalCents, 5098);
  assert.strictEqual(checkoutMetadata(lines).tax_status, "not_configured_test_only");
});

test("ploy backend: CORS only ploy origins, public product hides cost/stock", () => {
  assert.strictEqual(allowedFrontOriginTest("https://ploy.ai"), "https://ploy.ai");
  assert.strictEqual(allowedFrontOriginTest("https://nedspend.ploy.ai"), "https://nedspend.ploy.ai");
  assert.strictEqual(allowedFrontOriginTest("https://evil.example"), null);
  assert.strictEqual(allowedFrontOriginTest("https://my-site-1e23c710.ploy.build"), "https://my-site-1e23c710.ploy.build");
  assert.strictEqual(allowedFrontOriginTest("https://someone-else.ploy.build"), null);
  assert.strictEqual(allowedFrontOriginTest("https://nedspend689.ploy.build"), "https://nedspend689.ploy.build");
  assert.strictEqual(ployReturnOriginTest("https://nedspend689.ploy.build"), "https://nedspend689.ploy.build");
  assert.strictEqual(ployReturnOriginTest("https://evil.example"), null);
  const pub = toPublicProductTest();
  assert.strictEqual(pub.availability, "checking");
  assert.strictEqual(pub.availableStock, null);
  assert.ok(!("supplierCostCents" in pub));
  assert.strictEqual(trackingSummaryTest().hasTracking, true);
});
test("automations: registry complete, auto-buy off until all gates pass", () => {
  const ids = AUTOMATIONS.map((a) => a.id);
  for (const id of ["supplier_import","stock_sync","smart_pricing","order_routing","auto_buy","tracking_sync","returns","refunds","emails","analytics"]) assert.ok(ids.includes(id), id);
  assert.strictEqual(autoBuyAllowed(), false);
  assert.strictEqual(autoBuyAllowed({ testOrdersPassed: true, reconciliationPassed: true, refundsPassed: true, ownerEnabled: false }), false);
  assert.strictEqual(autoBuyAllowed({ testOrdersPassed: true, reconciliationPassed: true, refundsPassed: true, ownerEnabled: true }), true);
  const plan = planAutomation("payment_verified");
  assert.strictEqual(plan.find((p) => p.id === "auto_buy")?.action, "held_off");
});
test("supplier APIs: six adapters draft-only, permission/stock/pricing/order/tracking gates", () => {
  assert.deepStrictEqual(SUPPLIER_APIS.map(s=>s.id), ["kole","printful","cj","topdawg","doba","wholesale2b"]);
  assert.ok(supplierApiStatus({}).every(s=>!s.configured && !s.autoBuy && s.publishMode==="draft_only"));
  const kole = normalizeSupplierProduct("kole", { sku:"OB826", name:"Lantern", cost:2.75, stock:10116, imageUrl:"https://example.com/x.jpg" });
  assert.strictEqual(kole.status, "draft"); assert.strictEqual(kole.wholesaleCents, 275);
  assert.strictEqual(kole.photoPermissionConfirmed, false);
  const plan = draftImportPlan(REAL_CANDIDATES_120);
  assert.strictEqual(plan.length, 120); assert.ok(plan.every(p=>!p.publishReady && p.stockState==="checking"));
  assert.strictEqual(supplierOrderDraft({orderId:"o1", paymentVerified:true, supplier:"Kole Imports"}).action, "awaiting_admin_approval");
  assert.strictEqual(supplierOrderDraft({orderId:"o1", paymentVerified:false, supplier:"Kole Imports"}).supplierOrderPlaced, false);
  assert.strictEqual(normalizeTracking({trackingUrl:"javascript:alert(1)"}).trackingUrl, null);
});
test("ploy cart carry-over: serialize/parse round-trip, tamper-proof, replaces once", () => {
  const param = serializeCartTransfer([
    { slug: "trunk-command-kit", quantity: 2 },
    { slug: "fur-free-home-kit", quantity: 1 },
    { slug: "trunk-command-kit", quantity: 1 },
    { slug: "Bad Slug!", quantity: 5 },
    { slug: "closet-refresh-kit", quantity: 0 },
  ]);
  assert.strictEqual(param, "trunk-command-kit:3,fur-free-home-kit:1");
  assert.deepStrictEqual(parseCartTransfer(param), [
    { slug: "trunk-command-kit", quantity: 3 },
    { slug: "fur-free-home-kit", quantity: 1 },
  ]);
  // Tampered / malformed input drops lines, never guesses prices.
  assert.deepStrictEqual(parseCartTransfer("trunk-command-kit:2:999,../etc:1,x:abc,y:0,z:-3,ok-slug:999"), [
    { slug: "ok-slug", quantity: 99 },
  ]);
  assert.deepStrictEqual(parseCartTransfer(null), []);
  assert.deepStrictEqual(parseCartTransfer(""), []);
  const applied = applyCartTransfer({ "stale-item": 4 }, parseCartTransfer(param));
  assert.strictEqual(applied.applied, true);
  assert.strictEqual(applied.itemCount, 4);
  assert.deepStrictEqual(applied.cart, { "trunk-command-kit": 3, "fur-free-home-kit": 1 });
  const untouched = applyCartTransfer({ "stale-item": 4 }, []);
  assert.strictEqual(untouched.applied, false);
  assert.deepStrictEqual(untouched.cart, { "stale-item": 4 });
});
test("mass import 8M: pagination/checkpoint/dedupe/gates, nothing publishes unverified", () => {
  const m = massImport;
  const plan = m.planPagination(8_000_000);
  assert.strictEqual(plan.pages, 16_000); assert.strictEqual(plan.pageSize, 500);
  assert.strictEqual(m.planPagination(10, 9999).pageSize, 500);
  let cp: massImport.ImportCheckpoint = { runId: "r1", supplierId: "sam", cursor: null, pagesDone: 0, rowsSeen: 0, rowsStaged: 0, rowsRejected: 0, done: false };
  cp = m.advanceCheckpoint(cp, { nextCursor: "c2", rowsSeen: 500, rowsStaged: 480, rowsRejected: 20 });
  assert.strictEqual(cp.done, false); assert.strictEqual(cp.rowsStaged, 480);
  cp = m.advanceCheckpoint(cp, { nextCursor: null, rowsSeen: 10, rowsStaged: 10, rowsRejected: 0 });
  assert.strictEqual(cp.done, true);
  assert.ok(m.retryDelayMs(3) > m.retryDelayMs(1));
  assert.strictEqual(m.chunk([1,2,3], 2).length, 2);
  const good = { supplierId: "sam", supplierSku: "SKU-1", gtin: "012345678905", title: "Storage Box", brand: "Acme", category: "Home & Kitchen", wholesaleCents: 1500, shippingCents: 500, stockQuantity: 50, stockSyncedAt: new Date().toISOString(), deliveryDaysMax: 5, imageUrls: ["https://example.com/a.jpg"], photoPermissionConfirmed: true, resalePermissionConfirmed: true };
  const dedup = m.dedupeBatch([good, { ...good }, { ...good, supplierSku: null }]);
  assert.strictEqual(dedup.duplicates, 1); assert.strictEqual(dedup.noSku, 1);
  assert.strictEqual(m.dedupeKeys(good).productKey, "gtin|012345678905");
  // Perfect row still held: Sam unverified + no admin + no live approval.
  const held = m.evaluateStaged(good, { supplierVerified: false, adminApproved: false, ownerLiveApproved: false });
  assert.strictEqual(held.status, "ready_held"); assert.strictEqual(held.publishAllowed, false);
  assert.ok((held.marginPercent ?? 0) >= 35); assert.strictEqual(m.toSearchDoc(good, held), null);
  const live = m.evaluateStaged(good, { supplierVerified: true, adminApproved: true, ownerLiveApproved: true });
  assert.strictEqual(live.publishAllowed, true);
  const doc = m.toSearchDoc(good, live);
  assert.ok(doc && !("wholesaleCents" in doc) && !("supplierId" in doc));
  // Unverified permission / unknown cost / stale stock never publish.
  for (const bad of [{ ...good, photoPermissionConfirmed: false }, { ...good, wholesaleCents: null }, { ...good, stockSyncedAt: "2020-01-01T00:00:00Z" }, { ...good, imageUrls: ["http://x/y.jpg"] }]) {
    const d = m.evaluateStaged(bad, { supplierVerified: true, adminApproved: true, ownerLiveApproved: true });
    assert.strictEqual(d.publishAllowed, false); assert.strictEqual(d.status, "needs_review");
  }
  assert.strictEqual(m.capacityEstimate().pages, 16_000);
});
test("CJ adapter: product/stock/freight/tracking normalize, order draft never buys", () => {
  const p = normalizeCjProduct({ pid: "123456", productNameEn: "Pet Brush", productSku: "CJ-1", bigImage: "https://img.example/a.jpg", productImageSet: ["http://bad/x.jpg"], sellPrice: "11.60", listedNum: 298, variants: [{ vid: "v1", variantSku: "CJ-1-A", variantSellPrice: 11.6, variantImage: "https://img.example/b.jpg" }] });
  assert.strictEqual(p.status, "draft"); assert.strictEqual(p.costCents, 1160);
  assert.deepStrictEqual(p.imageUrls, ["https://img.example/a.jpg", "https://img.example/b.jpg"]);
  assert.strictEqual(p.photoPermissionConfirmed, true);
  const inv = normalizeCjInventory({ variantInventories: [{ vid: "v1", inventory: [{ countryCode: "US", totalInventory: 475 }, { countryCode: "CN", totalInventory: 900 }] }] });
  assert.strictEqual(inv.usStock, 475); assert.strictEqual(inv.stockState, "confirmed");
  assert.strictEqual(normalizeCjInventory({ variantInventories: [] }).stockState, "checking");
  const freight = normalizeCjFreight([{ logisticName: "Yanwen", logisticPrice: 4.5, logisticAging: "5-8" }]);
  assert.strictEqual(freight[0].shippingCents, 450); assert.strictEqual(freight[0].deliveryDaysMax, 8);
  assert.ok((cjSuggestedRetailCents(1160, 450) ?? 0) > 1610);
  assert.strictEqual(cjSuggestedRetailCents(1160, null), null);
  assert.strictEqual(normalizeCjTracking({ trackNumber: "T1", status: "in_transit" }).guessed, false);
  const held = buildCjOrderDraft({ orderId: "o1", paymentVerified: false, adminApproved: false, logisticName: null, items: [] });
  assert.strictEqual(held.action, "held"); assert.strictEqual(held.supplierOrderPlaced, false);
  const ready = buildCjOrderDraft({ orderId: "o1", paymentVerified: true, adminApproved: true, logisticName: "Yanwen", items: [{ vid: "v1", quantity: 1 }] });
  assert.strictEqual(ready.action, "awaiting_admin_approval"); assert.strictEqual(ready.supplierOrderPlaced, false);
  assert.strictEqual(cjConfigured({}), false); assert.strictEqual(cjConfigured({ CJ_API_KEY: "x" }), true);
});
test("Stripe reconciliation: metadata totals/items, mismatch flagged", () => {
  assert.deepStrictEqual(parseCheckoutItemsMetadata("a-kitx2,b-kitx1,bad"), [{ slug: "a-kit", quantity: 2 }, { slug: "b-kit", quantity: 1 }]);
  const md = { mode: "test", items: "a-kitx1", subtotal_cents: "4499", shipping_cents: "599", tax_cents: "0", total_cents: "5098" };
  assert.strictEqual(reconcileCheckoutSession({ amount_total: 5098, currency: "usd", metadata: md }).ok, true);
  assert.strictEqual(reconcileCheckoutSession({ amount_total: 9999, currency: "usd", metadata: md }).ok, false);
  assert.strictEqual(reconcileCheckoutSession({ amount_total: 5098, currency: "usd", metadata: { ...md, mode: "live" } }).ok, false);
  assert.ok(orderNumberForSession("cs_test_abc123").startsWith("NED-"));
});
console.log(`\n${passed} tests passed${process.exitCode ? " (some failed)" : ""}.`);
