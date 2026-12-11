// NED SPEND — order engine (pure functions, no network, no DB writes).
//
// What this does, in order, for a paid order:
//   1. Validate the cart: every line must exist, have quantity >= 1, and
//      be in stock (availableStock from the product_availability logic).
//   2. For each line, run the supplier selection engine
//      (lib/supplier-selection.ts) against that product's offers.
//   3. Route each line to the selected supplier and record the
//      reservation that WOULD be made (atomic reserve in the DB is done
//      by reserve_supplier_inventory() in migration 0002 — this module
//      only computes the routing decision, it never writes to a DB).
//   4. On any line with no eligible supplier or a margin below the
//      floor, the whole order goes to the exception queue — never sent
//      blindly, never partially charged to a supplier.
//
// This is a DRY-RUN / planning module: it returns the order draft, the
// supplier-order records to create, and any exceptions. A real checkout
// must call this only AFTER payment verification, and must then execute
// the reservations and supplier orders server-side with the service-role
// key. No real charges, no live DB writes from the client, ever.

import {
  DEFAULT_MIN_MARGIN_PERCENT,
  selectBestSupplier,
  type SelectionResult,
  type SupplierOffer,
} from "./supplier-selection";

export interface OrderCartLine {
  /** Product slug, matching the catalog. */
  slug: string;
  quantity: number;
}

export interface OrderProduct {
  slug: string;
  name: string;
  /** Retail price in cents. */
  priceCents: number;
  /** Units available (product_availability.available_stock). */
  availableStock: number;
  /** Minimum margin percent for this product. Default 35 (user floor). */
  minMarginPercent?: number;
}

export interface RoutedLine {
  slug: string;
  name: string;
  quantity: number;
  unitPriceCents: number;
  lineTotalCents: number;
  supplierId: string;
  supplierName: string;
  supplierProductId: string;
  totalCostCents: number;
  marginPercent: number;
  deliveryDaysMin: number | null;
  deliveryDaysMax: number | null;
  backupSupplierName: string | null;
  /** The reservation the server must make, atomically, on payment. */
  reservation: {
    supplierProductId: string;
    quantity: number;
    expiresMinutes: number;
  };
}

export interface OrderException {
  slug: string;
  reason: "no_eligible_supplier" | "margin_below_floor" | "out_of_stock" | "unknown_product" | "invalid_quantity";
  details: string;
}

export interface SupplierOrderRecord {
  /** One supplier order per supplier per customer order. */
  supplierId: string;
  supplierName: string;
  lines: RoutedLine[];
  subtotalCostCents: number;
  status: "pending";
}

export interface OrderDraft {
  orderId: string;
  status: "ready_to_route" | "exception";
  lines: RoutedLine[];
  supplierOrders: SupplierOrderRecord[];
  exceptions: OrderException[];
  subtotalCents: number;
  totalCostCents: number;
  grossProfitCents: number;
  /** Per-line selection results, for the admin exception view. */
  selections: Record<string, SelectionResult>;
  /**
   * The order_events records server code should insert (migration
   * 0007) once the order row exists. Only present for a routed order:
   * an exception draft has no order row, so there is nothing to write
   * events against and this is an empty list.
   */
  events: OrderEventRecord[];
}

// ---------------------------------------------------------------------------
// Order-events trail (migration 0007, table public.order_events).
// Pure record builders only: these return the rows server code would
// insert once 0007 is live and the order row exists. NOTHING here
// writes to a database. order_events has NO insert policy for
// authenticated users (migration 0007) — only the service role writes
// them, so a customer can never forge a "delivered" or
// "payment_confirmed" event. The order_id here is the draft id
// (NED-...); server code must map it to the DB order uuid before
// inserting, and must insert the rows only AFTER payment verification.
// ---------------------------------------------------------------------------

/** Event types this module ever emits — a subset of the 0007 check constraint. */
export type OrderEventType = "order_placed" | "payment_pending" | "supplier_routed";

export interface OrderEventRecord {
  /** Draft order id; server maps to the DB order uuid before insert. */
  order_id: string;
  event_type: OrderEventType;
  message: string;
  created_at: string;
}

function formatDollars(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

/**
 * Build the order_events for a routed order, in timeline order:
 * order_placed, payment_pending, then one supplier_routed per
 * supplier order. Returns an empty list for an exception draft —
 * no order row exists, so no events can be written for it.
 */
export function buildOrderEvents(
  orderId: string,
  status: "ready_to_route" | "exception",
  lines: RoutedLine[],
  supplierOrders: SupplierOrderRecord[],
  subtotalCents: number,
  createdAt?: string,
): OrderEventRecord[] {
  if (status !== "ready_to_route") return [];
  if (!orderId) throw new Error("order_events: orderId is required");
  const at = createdAt ?? new Date().toISOString();
  const events: OrderEventRecord[] = [
    {
      order_id: orderId,
      event_type: "order_placed",
      message: `Order ${orderId} placed — ${lines.length} line(s), subtotal ${formatDollars(subtotalCents)}.`,
      created_at: at,
    },
    {
      order_id: orderId,
      event_type: "payment_pending",
      message: "Payment pending verification — supplier orders are not sent until payment is confirmed.",
      created_at: at,
    },
  ];
  for (const supplierOrder of supplierOrders) {
    const slowest = Math.max(
      ...supplierOrder.lines.map((l) => l.deliveryDaysMax ?? 0),
    );
    events.push({
      order_id: orderId,
      event_type: "supplier_routed",
      message: `Routed to ${supplierOrder.supplierName}: ${supplierOrder.lines.length} line(s), supplier cost ${formatDollars(supplierOrder.subtotalCostCents)}${slowest > 0 ? `, delivery up to ${slowest} day(s)` : ""}.`,
      created_at: at,
    });
  }
  return events;
}

function newOrderId(): string {
  return `NED-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
}

export function buildOrder(
  cart: OrderCartLine[],
  products: OrderProduct[],
  offersBySlug: Record<string, SupplierOffer[]>,
  options: { reservationExpiresMinutes?: number } = {},
): OrderDraft {
  const expiresMinutes = options.reservationExpiresMinutes ?? 60;
  const lines: RoutedLine[] = [];
  const exceptions: OrderException[] = [];
  const selections: Record<string, SelectionResult> = {};

  for (const line of cart) {
    if (!Number.isInteger(line.quantity) || line.quantity < 1) {
      exceptions.push({
        slug: line.slug,
        reason: "invalid_quantity",
        details: `Quantity must be a whole number of at least 1, got ${line.quantity}.`,
      });
      continue;
    }
    const product = products.find((p) => p.slug === line.slug);
    if (!product) {
      exceptions.push({
        slug: line.slug,
        reason: "unknown_product",
        details: `No product with slug "${line.slug}" in the catalog.`,
      });
      continue;
    }
    if (product.availableStock < line.quantity) {
      exceptions.push({
        slug: line.slug,
        reason: "out_of_stock",
        details: `${product.name}: ${product.availableStock} available, ${line.quantity} requested.`,
      });
      continue;
    }
    const offers = offersBySlug[line.slug] ?? [];
    const selection = selectBestSupplier(product.priceCents, offers, line.quantity, {
      minMarginPercent: product.minMarginPercent ?? DEFAULT_MIN_MARGIN_PERCENT,
    });
    selections[line.slug] = selection;
    if (!selection.selected) {
      exceptions.push({
        slug: line.slug,
        reason: selection.exception?.reason === "margin_below_floor" ? "margin_below_floor" : "no_eligible_supplier",
        details: selection.exception?.details ?? "No eligible supplier.",
      });
      continue;
    }
    const s = selection.selected;
    lines.push({
      slug: product.slug,
      name: product.name,
      quantity: line.quantity,
      unitPriceCents: product.priceCents,
      lineTotalCents: product.priceCents * line.quantity,
      supplierId: s.offer.supplierId,
      supplierName: s.offer.supplierName,
      supplierProductId: s.offer.id,
      totalCostCents: s.totalCostCents * line.quantity,
      marginPercent: s.marginPercent,
      deliveryDaysMin: s.offer.deliveryDaysMin,
      deliveryDaysMax: s.offer.deliveryDaysMax,
      backupSupplierName: selection.backup?.offer.supplierName ?? null,
      reservation: {
        supplierProductId: s.offer.id,
        quantity: line.quantity,
        expiresMinutes,
      },
    });
  }

  const supplierOrders: SupplierOrderRecord[] = [];
  for (const line of lines) {
    const existing = supplierOrders.find((o) => o.supplierId === line.supplierId);
    if (existing) {
      existing.lines.push(line);
      existing.subtotalCostCents += line.totalCostCents;
    } else {
      supplierOrders.push({
        supplierId: line.supplierId,
        supplierName: line.supplierName,
        lines: [line],
        subtotalCostCents: line.totalCostCents,
        status: "pending",
      });
    }
  }

  const subtotalCents = lines.reduce((s, l) => s + l.lineTotalCents, 0);
  const totalCostCents = lines.reduce((s, l) => s + l.totalCostCents, 0);
  const status = exceptions.length > 0 ? "exception" : "ready_to_route";
  const orderId = newOrderId();

  return {
    orderId,
    status,
    lines,
    supplierOrders,
    exceptions,
    subtotalCents,
    totalCostCents,
    grossProfitCents: subtotalCents - totalCostCents,
    selections,
    events: buildOrderEvents(orderId, status, lines, supplierOrders, subtotalCents),
  };
}
