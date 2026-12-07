// NED SPEND — fulfillment engine (Batch 7, pure functions, no network).
//
// What this does, for a PAID order only:
//   1. Refuses outright when payment is not verified — no supplier
//      order is ever built, recorded, or sent before payment is
//      confirmed. The caller gets an exception, not a purchase order.
//   2. Builds one supplier purchase order per supplier from the routed
//      lines of an order draft (see lib/order-engine.ts).
//   3. Gives every purchase order a deterministic idempotency key
//      (order id + supplier id + a hash of the lines), so a repeated
//      submission returns the same result and never creates a second
//      purchase order for the same lines.
//   4. On a supplier rejection, tries the approved backup supplier for
//      those lines; only when there is no backup does the line go to
//      the exception queue.
//
// DRY-RUN ONLY: this module never makes an HTTP call, never charges
// anything, and never contacts a real supplier. A submission is
// recorded as a "dry_run_submitted" attempt in the caller's store, and
// the real supplier API call is a later step that must read the
// idempotency key from the store first. Automatic supplier purchasing
// stays DISABLED until test orders, reconciliation and refunds work
// (user rule) — this module is the decision layer, not the trigger.
//
// Server-only: purchase orders carry supplier costs. Never import this
// module from a client component.

import { createHash } from "node:crypto";

export type PaymentStatus = "verified" | "pending" | "failed" | "unverified";

export interface FulfillmentLine {
  slug: string;
  name: string;
  quantity: number;
  /** Supplier product id (supplier_products row) this line is routed to. */
  supplierProductId: string;
  /** One unit's supplier cost, in cents, before shipping. */
  unitCostCents: number;
  /** One unit's supplier shipping, in cents. */
  unitShippingCents: number;
}

export interface BackupOffer {
  supplierId: string;
  supplierName: string;
  supplierProductId: string;
  unitCostCents: number;
  unitShippingCents: number;
}

export interface FulfillmentRequest {
  orderId: string;
  paymentStatus: PaymentStatus;
  /** Routed lines, one entry per product line of the order. */
  lines: FulfillmentLine[];
  /** The supplier the order engine routed each line to. */
  supplierId: string;
  supplierName: string;
  /** Approved backup offers, keyed by product slug, for rejection fallback. */
  backupOffers?: Record<string, BackupOffer>;
}

export interface SupplierPurchaseOrder {
  idempotencyKey: string;
  orderId: string;
  supplierId: string;
  supplierName: string;
  lines: FulfillmentLine[];
  /** Supplier cost + shipping for the whole purchase order, in cents. */
  totalCostCents: number;
  status: "dry_run_submitted" | "duplicate_skipped" | "backup_used";
  /** True when this PO was built from a backup supplier after a rejection. */
  usedBackup: boolean;
}

export type FulfillmentAttemptStatus =
  | "dry_run_submitted"
  | "duplicate_skipped"
  | "rejected"
  | "exception";

export interface FulfillmentAttempt {
  idempotencyKey: string;
  orderId: string;
  supplierId: string;
  supplierName: string;
  status: FulfillmentAttemptStatus;
  message: string;
  createdAt: string;
}

export interface FulfillmentException {
  slug: string | null;
  reason:
    | "payment_not_verified"
    | "supplier_rejected_no_backup"
    | "empty_order"
    | "invalid_line";
  details: string;
}

export interface FulfillmentResult {
  orderId: string;
  status: "submitted" | "partial" | "exception";
  supplierOrders: SupplierPurchaseOrder[];
  attempts: FulfillmentAttempt[];
  exceptions: FulfillmentException[];
}

/**
 * The idempotency store. The caller owns it: in production this is the
 * supplier_orders table (migration 0002) keyed by idempotency key; in
 * tests and dry runs it is an in-memory map. The engine never creates
 * a second purchase order for a key already in the store.
 */
export interface FulfillmentStore {
  get(key: string): FulfillmentAttempt | undefined;
  record(attempt: FulfillmentAttempt): void;
}

export class InMemoryFulfillmentStore implements FulfillmentStore {
  private attempts = new Map<string, FulfillmentAttempt>();

  get(key: string): FulfillmentAttempt | undefined {
    return this.attempts.get(key);
  }

  record(attempt: FulfillmentAttempt): void {
    this.attempts.set(attempt.idempotencyKey, attempt);
  }

  get size(): number {
    return this.attempts.size;
  }
}

/**
 * Deterministic idempotency key: order id + supplier id + a hash of
 * the sorted lines (slug, quantity, supplier product id, unit costs).
 * Same order + same supplier + same lines = same key, every time.
 */
export function computeIdempotencyKey(
  orderId: string,
  supplierId: string,
  lines: FulfillmentLine[],
): string {
  if (!orderId) throw new Error("fulfillment: orderId is required");
  if (!supplierId) throw new Error("fulfillment: supplierId is required");
  const canonical = [...lines]
    .sort((a, b) => a.slug.localeCompare(b.slug))
    .map(
      (l) =>
        `${l.slug}:${l.quantity}:${l.supplierProductId}:${l.unitCostCents}:${l.unitShippingCents}`,
    )
    .join("|");
  const hash = createHash("sha256")
    .update(`${orderId}|${supplierId}|${canonical}`)
    .digest("hex")
    .slice(0, 16);
  return `ful-${orderId}-${supplierId}-${hash}`;
}

function lineCostCents(line: FulfillmentLine): number {
  return (line.unitCostCents + line.unitShippingCents) * line.quantity;
}

function buildPurchaseOrder(
  orderId: string,
  supplierId: string,
  supplierName: string,
  lines: FulfillmentLine[],
  usedBackup: boolean,
  status: SupplierPurchaseOrder["status"],
): SupplierPurchaseOrder {
  return {
    idempotencyKey: computeIdempotencyKey(orderId, supplierId, lines),
    orderId,
    supplierId,
    supplierName,
    lines,
    totalCostCents: lines.reduce((s, l) => s + lineCostCents(l), 0),
    status,
    usedBackup,
  };
}

export interface FulfillmentOptions {
  /** "Now" for attempt timestamps. Defaults to the real current time. */
  now?: Date | string;
  /**
   * Dry-run simulation hook ONLY: supplier ids that reject the
   * purchase order, so the backup path can be tested. In production
   * this is the supplier API's real response, not a flag.
   */
  rejectSuppliers?: Set<string>;
}

/**
 * Submit a paid order to its supplier (dry run). Returns the purchase
 * order(s), the attempt trail, and any exceptions. Repeating the same
 * call with the same store returns the same purchase order marked
 * "duplicate_skipped" and records no new purchase order.
 */
export function submitFulfillment(
  request: FulfillmentRequest,
  store: FulfillmentStore,
  options: FulfillmentOptions = {},
): FulfillmentResult {
  const at = options.now ? new Date(options.now).toISOString() : new Date().toISOString();
  const attempts: FulfillmentAttempt[] = [];
  const exceptions: FulfillmentException[] = [];
  const supplierOrders: SupplierPurchaseOrder[] = [];

  // Rule 1: never submit before payment is verified.
  if (request.paymentStatus !== "verified") {
    return {
      orderId: request.orderId,
      status: "exception",
      supplierOrders: [],
      attempts: [],
      exceptions: [
        {
          slug: null,
          reason: "payment_not_verified",
          details: `Order ${request.orderId}: payment status is "${request.paymentStatus}" — supplier orders are not sent until payment is verified.`,
        },
      ],
    };
  }

  if (request.lines.length === 0) {
    return {
      orderId: request.orderId,
      status: "exception",
      supplierOrders: [],
      attempts: [],
      exceptions: [
        {
          slug: null,
          reason: "empty_order",
          details: `Order ${request.orderId} has no lines to fulfil.`,
        },
      ],
    };
  }

  for (const line of request.lines) {
    if (!Number.isInteger(line.quantity) || line.quantity < 1) {
      exceptions.push({
        slug: line.slug,
        reason: "invalid_line",
        details: `Line "${line.slug}": quantity must be a whole number of at least 1, got ${line.quantity}.`,
      });
    }
    if (line.unitCostCents < 0 || line.unitShippingCents < 0) {
      exceptions.push({
        slug: line.slug,
        reason: "invalid_line",
        details: `Line "${line.slug}": supplier costs must not be negative.`,
      });
    }
  }
  if (exceptions.length > 0) {
    return { orderId: request.orderId, status: "exception", supplierOrders: [], attempts: [], exceptions };
  }

  // Rule 2 + 3: one purchase order per supplier, deduplicated by key.
  const key = computeIdempotencyKey(request.orderId, request.supplierId, request.lines);
  const existing = store.get(key);
  if (existing && existing.status === "dry_run_submitted") {
    attempts.push({
      idempotencyKey: key,
      orderId: request.orderId,
      supplierId: request.supplierId,
      supplierName: request.supplierName,
      status: "duplicate_skipped",
      message: `Duplicate submission skipped — purchase order ${key} was already submitted for order ${request.orderId}.`,
      createdAt: at,
    });
    supplierOrders.push(
      buildPurchaseOrder(
        request.orderId,
        request.supplierId,
        request.supplierName,
        request.lines,
        false,
        "duplicate_skipped",
      ),
    );
    return {
      orderId: request.orderId,
      status: "submitted",
      supplierOrders,
      attempts,
      exceptions,
    };
  }

  // Rule 4: supplier rejection -> approved backup, else exception queue.
  if (options.rejectSuppliers?.has(request.supplierId)) {
    attempts.push({
      idempotencyKey: key,
      orderId: request.orderId,
      supplierId: request.supplierId,
      supplierName: request.supplierName,
      status: "rejected",
      message: `${request.supplierName} rejected the purchase order for order ${request.orderId}.`,
      createdAt: at,
    });
    const backups = request.lines.map((line) => request.backupOffers?.[line.slug]);
    const linesWithBackup = request.lines.filter((l) => request.backupOffers?.[l.slug]);
    const linesWithoutBackup = request.lines.filter((l) => !request.backupOffers?.[l.slug]);
    for (const line of linesWithoutBackup) {
      exceptions.push({
        slug: line.slug,
        reason: "supplier_rejected_no_backup",
        details: `${request.supplierName} rejected the order and no approved backup supplier is mapped for "${line.name}".`,
      });
    }
    if (linesWithBackup.length === 0) {
      return { orderId: request.orderId, status: "exception", supplierOrders, attempts, exceptions };
    }
    // Lines with a backup still get a backup purchase order; the
    // lines without one go to the exception queue (partial result).
    const byBackup = new Map<string, { name: string; lines: FulfillmentLine[] }>();
    for (const line of linesWithBackup) {
      const backup = request.backupOffers![line.slug]!;
      const entry = byBackup.get(backup.supplierId) ?? { name: backup.supplierName, lines: [] };
      entry.lines.push({
        ...line,
        supplierProductId: backup.supplierProductId,
        unitCostCents: backup.unitCostCents,
        unitShippingCents: backup.unitShippingCents,
      });
      byBackup.set(backup.supplierId, entry);
    }
    for (const [backupSupplierId, entry] of byBackup) {
      const backupKey = computeIdempotencyKey(request.orderId, backupSupplierId, entry.lines);
      const po = buildPurchaseOrder(
        request.orderId,
        backupSupplierId,
        entry.name,
        entry.lines,
        true,
        "backup_used",
      );
      store.record({
        idempotencyKey: backupKey,
        orderId: request.orderId,
        supplierId: backupSupplierId,
        supplierName: entry.name,
        status: "dry_run_submitted",
        message: `Purchase order submitted (dry run) to backup supplier ${entry.name} for order ${request.orderId} after ${request.supplierName} rejected it.`,
        createdAt: at,
      });
      attempts.push({
        idempotencyKey: backupKey,
        orderId: request.orderId,
        supplierId: backupSupplierId,
        supplierName: entry.name,
        status: "dry_run_submitted",
        message: `Purchase order submitted (dry run) to backup supplier ${entry.name} for order ${request.orderId} after ${request.supplierName} rejected it.`,
        createdAt: at,
      });
      supplierOrders.push(po);
    }
    return {
      orderId: request.orderId,
      status: linesWithoutBackup.length > 0 ? "partial" : "submitted",
      supplierOrders,
      attempts,
      exceptions,
    };
  }

  // Normal path: record the attempt, return the purchase order.
  store.record({
    idempotencyKey: key,
    orderId: request.orderId,
    supplierId: request.supplierId,
    supplierName: request.supplierName,
    status: "dry_run_submitted",
    message: `Purchase order submitted (dry run) to ${request.supplierName} for order ${request.orderId}.`,
    createdAt: at,
  });
  attempts.push({
    idempotencyKey: key,
    orderId: request.orderId,
    supplierId: request.supplierId,
    supplierName: request.supplierName,
    status: "dry_run_submitted",
    message: `Purchase order submitted (dry run) to ${request.supplierName} for order ${request.orderId}.`,
    createdAt: at,
  });
  supplierOrders.push(
    buildPurchaseOrder(
      request.orderId,
      request.supplierId,
      request.supplierName,
      request.lines,
      false,
      "dry_run_submitted",
    ),
  );
  return { orderId: request.orderId, status: "submitted", supplierOrders, attempts, exceptions };
}
