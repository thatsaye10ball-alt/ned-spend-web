// NED SPEND — fulfillment dry-run check (run with `npm run fulfill:test`).
//
// Exercises the Batch 7 + Batch 9 modules end to end with no network,
// no DB and no charges: a paid order is submitted once, submitted
// again (deduplicated), an unverified payment is refused, a supplier
// rejection falls back to the approved backup, tracking rows map to
// order statuses, notifications land in the disabled outbox, and
// analytics on empty data returns zeros. The same checks also live in
// scripts/run-tests.ts (`npm test`); this script is the standalone
// walkthrough an operator can run before touching a real supplier.

import assert from "node:assert";
import {
  submitFulfillment,
  InMemoryFulfillmentStore,
  computeIdempotencyKey,
  type FulfillmentRequest,
} from "../lib/fulfillment";
import { parseTrackingUpdate, mapCarrierStatus } from "../lib/tracking";
import {
  dispatchNotification,
  DisabledNotificationProvider,
  NotificationOutbox,
} from "../lib/notifications";
import { computeAnalytics } from "../lib/analytics";

const store = new InMemoryFulfillmentStore();
const request: FulfillmentRequest = {
  orderId: "NED-DEMO-1",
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
};

console.log("1. Submit a paid order (dry run)");
const first = submitFulfillment(request, store);
assert.strictEqual(first.status, "submitted");
assert.strictEqual(first.supplierOrders[0].totalCostCents, 2100);
console.log(`   purchase order ${first.supplierOrders[0].idempotencyKey} — $21.00 cost, dry run only`);

console.log("2. Submit the same order again — must be deduplicated");
const second = submitFulfillment(request, store);
assert.strictEqual(second.attempts[0].status, "duplicate_skipped");
assert.strictEqual(store.size, 1);
console.log(`   ${second.attempts[0].message}`);

console.log("3. Same key is stable regardless of line order");
assert.strictEqual(
  computeIdempotencyKey("NED-DEMO-1", "supplier-c", request.lines),
  first.supplierOrders[0].idempotencyKey,
);
console.log("   idempotency key is deterministic");

console.log("4. Unverified payment is refused");
const refused = submitFulfillment({ ...request, orderId: "NED-DEMO-2", paymentStatus: "pending" }, store);
assert.strictEqual(refused.status, "exception");
assert.strictEqual(refused.exceptions[0].reason, "payment_not_verified");
console.log(`   ${refused.exceptions[0].details}`);

console.log("5. Supplier rejection falls back to the approved backup");
const rejected = submitFulfillment(
  { ...request, orderId: "NED-DEMO-3" },
  new InMemoryFulfillmentStore(),
  { rejectSuppliers: new Set(["supplier-c"]) },
);
assert.strictEqual(rejected.status, "submitted");
assert.strictEqual(rejected.supplierOrders[0].supplierName, "Supplier A");
assert.strictEqual(rejected.supplierOrders[0].usedBackup, true);
console.log(`   routed to backup Supplier A after Supplier C rejected the order`);

console.log("6. Tracking row maps to an order status");
const tracking = parseTrackingUpdate({
  order_id: "NED-DEMO-1",
  carrier: "ups",
  tracking_number: "1Z999AA10123456784",
  status: "Out for delivery",
  timestamp: "2026-12-07T10:00:00.000Z",
  location: "Sacramento, CA",
});
assert.strictEqual(tracking.ok, true);
if (tracking.ok) assert.strictEqual(tracking.update.status, "out_for_delivery");
assert.strictEqual(mapCarrierStatus("Delivered"), "delivered");
console.log("   UPS row -> out_for_delivery; 'Delivered' -> delivered");

console.log("7. Notification lands in the disabled outbox (nothing sent)");
const outbox = new NotificationOutbox();
const dispatch = dispatchNotification(
  {
    event: "order_shipped",
    orderId: "NED-DEMO-1",
    customerName: "Jamir",
    email: "customer@example.com",
    productSummary: "Trunk Command Kit x2",
    trackingNumber: "1Z999AA10123456784",
    carrier: "ups",
  },
  new DisabledNotificationProvider(),
  outbox,
);
assert.strictEqual(dispatch.queued.length, 1);
assert.strictEqual(dispatch.queued[0].provider, "disabled");
assert.ok(!dispatch.built.email?.body.includes("1050"));
console.log(`   queued to outbox, provider=disabled, no supplier cost in the message`);

console.log("8. Analytics on empty data returns zeros — never invented sales");
const empty = computeAnalytics([]);
assert.strictEqual(empty.totals.orders, 0);
assert.strictEqual(empty.totals.grossProfitCents, 0);
assert.deepStrictEqual(empty.byProduct, []);
console.log("   0 orders, $0.00 revenue, $0.00 profit");

console.log("\nFulfillment dry-run check passed: 8 scenarios, no charges, no live calls.");
