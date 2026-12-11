// NED SPEND — fulfilment worker (DRY-RUN ONLY).
//
// Reads a JSON order file, runs the order engine (lib/order-engine.ts)
// against the seed catalog and seed supplier offers, and prints the
// supplier routing decisions: which supplier each line goes to, the
// reservation that WOULD be made, and any lines that would go to the
// exception queue.
//
// It writes NOTHING — no database, no supplier order, no reservation,
// no email. It never calls a supplier API and needs no credentials.
// The live worker (same routing logic, executed server-side with the
// service-role key after payment verification) is a later step.
//
// Usage:
//   npm run fulfill:orders -- --file scripts/sample-order.json
//   npm run fulfill:orders -- --file <path-to-order.json>

import { readFileSync } from "node:fs";
import { SEED_PRODUCTS } from "../lib/seed-products";
import { SEED_SUPPLIER_DATA } from "../lib/seed-supplier-offers-data";
import { buildOrder, type OrderCartLine } from "../lib/order-engine";
import type { SupplierOffer } from "../lib/supplier-selection";

function parseArgs(argv: string[]): { file: string } {
  let file = "";
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--file" && argv[i + 1]) file = argv[++i];
  }
  if (!file) {
    console.error("Usage: npm run fulfill:orders -- --file <order.json>");
    process.exit(1);
  }
  return { file };
}

function main(): void {
  const { file } = parseArgs(process.argv.slice(2));
  const raw: unknown = JSON.parse(readFileSync(file, "utf-8"));
  const order = raw as { orderId?: string; cart: OrderCartLine[] };
  if (!order || !Array.isArray(order.cart)) {
    console.error(`Invalid order file ${file}: expected { "cart": [{ "slug": ..., "quantity": ... }] }.`);
    process.exit(1);
  }

  const products = SEED_PRODUCTS.map((p) => ({
    slug: p.slug,
    name: p.name,
    priceCents: Math.round(p.price * 100),
    availableStock: p.availableStock,
    minMarginPercent: 35, // user floor 2026-12-11 (50% target when possible)
  }));
  const offersBySlug: Record<string, SupplierOffer[]> = {};
  for (const data of SEED_SUPPLIER_DATA) {
    offersBySlug[data.slug] = data.offers;
  }

  const draft = buildOrder(order.cart, products, offersBySlug);

  console.log(`Order: ${order.orderId ?? draft.orderId} (DRY RUN — nothing was written)`);
  console.log(`Status: ${draft.status}`);
  console.log(`Subtotal: $${(draft.subtotalCents / 100).toFixed(2)} · supplier cost: $${(draft.totalCostCents / 100).toFixed(2)} · gross profit: $${(draft.grossProfitCents / 100).toFixed(2)}`);
  console.log("");
  for (const line of draft.lines) {
    console.log(
      `  ROUTE ${line.quantity} × ${line.name} → ${line.supplierName} ` +
        `(cost $${(line.totalCostCents / 100).toFixed(2)}, margin ${line.marginPercent.toFixed(1)}%, ` +
        `delivery ${line.deliveryDaysMin ?? "?"}–${line.deliveryDaysMax ?? "?"} days` +
        `${line.backupSupplierName ? `, backup ${line.backupSupplierName}` : ", no backup"})`,
    );
    console.log(
      `    WOULD RESERVE ${line.reservation.quantity} unit(s) of supplier product ${line.reservation.supplierProductId} (expires in ${line.reservation.expiresMinutes} min)`,
    );
  }
  for (const supplierOrder of draft.supplierOrders) {
    console.log(
      `  SUPPLIER ORDER (would create): ${supplierOrder.supplierName} — ${supplierOrder.lines.length} line(s), cost $${(supplierOrder.subtotalCostCents / 100).toFixed(2)}, status pending`,
    );
  }
  for (const exception of draft.exceptions) {
    console.log(`  EXCEPTION — ${exception.slug}: ${exception.reason}: ${exception.details}`);
  }
  if (draft.status === "exception") {
    console.log("");
    console.log("Order goes to the exception queue — it is NOT routed to any supplier.");
    process.exit(1);
  }
  console.log("");
  console.log("Dry run complete — no reservations, supplier orders, or charges were made.");
}

main();
