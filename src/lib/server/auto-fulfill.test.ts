// Pure-helper tests for gated auto-fulfillment. No network, no secrets.
// Run: node --test src/lib/server/auto-fulfill.test.ts
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  autoBuyBlockers,
  cashFlowDecision,
  orderTimeline,
  buildCjOrderPayload,
  buildPrintfulOrderPayload,
  supplierExternalRef,
  type ShippingInfo,
} from "./api.ts";

const shipping: ShippingInfo = {
  name: "Test Buyer", address1: "1 Main St", address2: null,
  city: "Sacramento", state: "CA", postalCode: "95835",
  country: "US", email: "buyer@example.com",
};
const order = {
  payment_status: "paid", fulfillment_status: "awaiting_admin_approval",
  shipping_name: "Test Buyer", shipping_address_line1: "1 Main St",
  shipping_city: "Sacramento", shipping_state: "CA",
  shipping_postal_code: "95835", shipping_country: "US",
};
const NOW = Date.parse("2026-12-12T12:00:00Z");
const fresh = new Date(NOW - 3600_000).toISOString();
const cjOffer = {
  id: "offer-cj", product_id: "p1", supplier_id: "s-cj", supplier_sku: "CJVAR-1",
  cost_cents: 500, shipping_cents: 300, stock_quantity: 10,
  last_synced_at: fresh, is_approved: true, suppliers: { name: "CJdropshipping" },
};
const pfOffer = {
  id: "offer-pf", product_id: "p2", supplier_id: "s-pf", supplier_sku: "12345",
  cost_cents: 900, shipping_cents: 0, stock_quantity: 5,
  last_synced_at: fresh, is_approved: true, suppliers: { name: "Printful" },
};
const gate = (over: Record<string, unknown> = {}) => autoBuyBlockers({
  autoBuyEnabled: true, stripeTestMode: true, cjConfigured: true,
  printfulConfigured: true, cjLogisticName: "Test Logistic", now: NOW,
  order, items: [{ productId: "p1", quantity: 2 }], offers: [cjOffer],
  ...over,
} as Parameters<typeof autoBuyBlockers>[0]);

describe("supplierExternalRef", () => {
  test("deterministic and <=50 chars with suffix kept", () => {
    assert.equal(supplierExternalRef("NED-ABC123", "CJ"), "NED-ABC123-CJ");
    const long = supplierExternalRef("N".repeat(80), "PF");
    assert.equal(long.length, 50);
    assert.ok(long.endsWith("-PF"));
  });
});

describe("buildCjOrderPayload", () => {
  test("sandbox balance-pay payload with variant skus", () => {
    const p = buildCjOrderPayload({
      orderNumber: "NED-ABC123", shipping, logisticName: "Test Logistic",
      isSandbox: 1, items: [{ sku: "CJVAR-1", quantity: 2 }],
    });
    assert.equal(p.orderNumber, "NED-ABC123-CJ");
    assert.equal(p.isSandbox, 1);
    assert.equal(p.payType, 2);
    assert.equal(p.shopLogisticsType, 2);
    assert.equal(p.fromCountryCode, "US");
    assert.equal(p.shippingCountry, "United States");
    assert.equal(p.shippingCountryCode, "US");
    assert.equal(p.shippingZip, "95835");
    assert.deepEqual(p.products, [{ sku: "CJVAR-1", quantity: 2 }]);
  });
});

describe("buildPrintfulOrderPayload", () => {
  test("external_id and numeric sync_variant_id", () => {
    const p = buildPrintfulOrderPayload({
      orderNumber: "NED-ABC123", shipping,
      items: [{ syncVariantId: 12345, quantity: 1 }],
    });
    assert.equal(p.external_id, "NED-ABC123-PF");
    assert.equal(p.recipient.state_code, "CA");
    assert.equal(p.recipient.country_code, "US");
    assert.deepEqual(p.items, [{ sync_variant_id: 12345, quantity: 1 }]);
  });
});

describe("autoBuyBlockers", () => {
  test("eligible CJ offer passes and is chosen", () => {
    const r = gate();
    assert.deepEqual(r.blockers, []);
    assert.equal(r.lines[0].supplierName, "CJdropshipping");
    assert.equal(r.lines[0].supplierSku, "CJVAR-1");
  });
  test("mixed cart chooses one line per product/supplier", () => {
    const r = gate({
      items: [{ productId: "p1", quantity: 1 }, { productId: "p2", quantity: 1 }],
      offers: [cjOffer, pfOffer],
    });
    assert.deepEqual(r.blockers, []);
    assert.deepEqual(r.lines.map((l) => l.supplierName), ["CJdropshipping", "Printful"]);
  });
  test("auto-buy off and live mode are blockers", () => {
    assert.ok(gate({ autoBuyEnabled: false }).blockers.some((b) => b.includes("AUTO_BUY_ENABLED")));
    assert.ok(gate({ stripeTestMode: false }).blockers
      .some((b) => b.includes("live auto-buy not enabled")));
  });
  test("unpaid order blocks with payment_failed", () => {
    const r = gate({ order: { ...order, payment_status: "review" } });
    assert.equal(r.reason, "payment_failed");
    assert.deepEqual(r.lines, []);
  });
  test("missing shipping fields block", () => {
    const r = gate({ order: { ...order, shipping_postal_code: null } });
    assert.ok(r.blockers.some((b) => b.includes("postal")));
  });
  test("already supplier_ordered / approved never re-orders", () => {
    assert.ok(gate({ order: { ...order, fulfillment_status: "supplier_ordered" } })
      .blockers.some((b) => b.includes("no double order")));
    assert.ok(gate({ order: { ...order, fulfillment_status: "approved" } })
      .blockers.some((b) => b.includes("already claimed")));
  });
  test("stale sync, low stock, unapproved, missing logistic, bad Printful sku block", () => {
    const stale = gate({ offers: [{ ...cjOffer, last_synced_at: new Date(NOW - 25 * 3600_000).toISOString() }] });
    assert.equal(stale.reason, "sync_stale");
    const stock = gate({ offers: [{ ...cjOffer, stock_quantity: 1 }] });
    assert.equal(stock.reason, "stock_changed");
    assert.ok(gate({ offers: [{ ...cjOffer, is_approved: false }] })
      .blockers.some((b) => b.includes("no approved supplier offer")));
    assert.ok(gate({ cjLogisticName: null })
      .blockers.some((b) => b.includes("CJ_LOGISTIC_NAME")));
    assert.ok(gate({
      items: [{ productId: "p2", quantity: 1 }],
      offers: [{ ...pfOffer, supplier_sku: "not-numeric" }],
    }).blockers.some((b) => b.includes("sync_variant_id")));
  });
});

describe("cashFlowDecision — never personal funds", () => {
  test("test mode sandbox/draft allowed at $0 charge", () => {
    assert.equal(cashFlowDecision({ testMode: true, supplierTotalCents: 1200, availableCents: null }).allowed, true);
  });
  test("live queues when settled funds are short, incl. reserve", () => {
    const r = cashFlowDecision({ testMode: false, supplierTotalCents: 1200, availableCents: 1300, reserveCents: 200 });
    assert.equal(r.allowed, false); assert.equal(r.queued, true); assert.equal(r.requiredCents, 1400);
    assert.ok(r.blocker?.includes("personal funds never used"));
  });
  test("live queues when balance cannot be verified (pending does not count)", () => {
    assert.equal(cashFlowDecision({ testMode: false, supplierTotalCents: 1200, availableCents: null }).queued, true);
  });
  test("live allowed with settled funds or written supplier credit", () => {
    assert.equal(cashFlowDecision({ testMode: false, supplierTotalCents: 1200, availableCents: 1400, reserveCents: 200 }).allowed, true);
    assert.equal(cashFlowDecision({ testMode: false, supplierTotalCents: 1200, availableCents: 0, supplierCreditApproved: true }).allowed, true);
  });
});

describe("orderTimeline — label is not shipped", () => {
  const stage = (o: Record<string, unknown>, s: Record<string, unknown> | null, id: string) =>
    orderTimeline(o as never, s as never).find((x) => x.id === id)!;
  test("paid + supplier ordered = preparing current, shipped upcoming", () => {
    const o = { payment_status: "paid", fulfillment_status: "supplier_ordered" };
    assert.equal(stage(o, null, "payment").state, "completed");
    assert.equal(stage(o, { status: "label_created" }, "shipped").state, "current");
    assert.equal(stage(o, { status: "label_created" }, "delivered").state, "upcoming");
  });
  test("carrier acceptance marks shipped/in transit; delivered completes all", () => {
    const o = { payment_status: "paid", fulfillment_status: "shipped" };
    assert.equal(stage(o, { status: "in_transit" }, "shipped").state, "completed");
    assert.equal(stage(o, { status: "out_for_delivery" }, "out_for_delivery").state, "completed");
    assert.ok(orderTimeline({ payment_status: "paid", fulfillment_status: "delivered" } as never,
      { status: "delivered" } as never).every((x) => x.state === "completed"));
  });
  test("queued exception shows honest preparing message", () => {
    const r = stage({ payment_status: "paid", fulfillment_status: "exception" }, null, "preparing");
    assert.ok(r.message.includes("reviewing"));
  });
});
