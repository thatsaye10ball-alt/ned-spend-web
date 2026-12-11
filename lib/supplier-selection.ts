// NED SPEND — supplier selection engine (TypeScript).
// Pure functions: no database, no network, no Supabase. This is the
// authoritative scorer. The SQL function select_best_supplier() in migration
// 0002 is a first-pass approximation of the same rules for use inside the
// database; the two agree on eligibility, and the TypeScript score below
// adds a small cancellation-rate penalty on top of the SQL formula.
//
// Spec (2026-12-07): pick the BEST ELIGIBLE supplier, not the cheapest.
//   1. Find all approved suppliers mapped to the product.
//   2. Drop suppliers that cannot fulfil: not active, not approved, stale
//      or unreliable inventory data, insufficient unreserved stock.
//   3. Drop suppliers whose total cost breaks the margin floor.
//   4. Score the rest on total cost, delivery speed, reliability /
//      cancellation history, and stock buffer. Highest score wins.
//   5. If no supplier qualifies, the order goes to the exception queue —
//      never sent blindly. The second-ranked eligible supplier is the
//      approved backup.

export type SyncStatus = "ok" | "stale" | "error" | "never";
export type SupplierStatus = "active" | "pending" | "paused";

export interface SupplierOffer {
  id: string;
  supplierId: string;
  supplierName: string;
  /** Cost of one unit from this supplier, in cents, before shipping. */
  costCents: number;
  /** Shipping for one unit from this supplier, in cents. */
  shippingCents: number;
  deliveryDaysMin: number | null;
  deliveryDaysMax: number | null;
  stockQuantity: number;
  /** Units already reserved for other accepted orders. */
  reservedQuantity?: number;
  /** When this supplier's stock/cost was last synced. Null = never synced. */
  lastSyncedAt: string | Date | null;
  syncStatus: SyncStatus;
  /** 0–100. Higher is more reliable. */
  reliabilityScore: number;
  /** 0–1 share of past orders this supplier cancelled. */
  cancellationRate: number;
  /** Has NED SPEND approved this supplier for this product? */
  isApproved: boolean;
  supplierStatus: SupplierStatus;
}

export interface SelectionOptions {
  /** Minimum gross margin on the selling price, before ads. Default 35
      (user rule 2026-12-11: 35% minimum, 50% when possible). */
  minMarginPercent?: number;
  /** Max age of synced data before it is treated as stale. Default 1440 (24h). */
  maxSyncAgeMinutes?: number;
  /** "Now" for freshness checks. Defaults to the real current time. */
  now?: Date | string;
}

export interface RankedOffer {
  offer: SupplierOffer;
  totalCostCents: number;
  availableStock: number;
  marginPercent: number;
  /** Higher is better. Only meaningful for eligible offers. */
  score: number;
  eligible: boolean;
  /** Every reason this offer was accepted or rejected, in plain language. */
  reasons: string[];
}

export interface SelectionException {
  reason:
    | "no_eligible_supplier"
    | "margin_below_floor"
    | "supplier_rejected";
  details: string;
}

export interface SelectionResult {
  /** The supplier to order from, or null when none qualifies. */
  selected: RankedOffer | null;
  /** The approved backup (second-ranked eligible), or null. */
  backup: RankedOffer | null;
  /** Every offer, ranked best-first, eligible ones first. */
  ranked: RankedOffer[];
  eligible: RankedOffer[];
  /** Set when nothing qualifies — the order belongs in the exception queue. */
  exception: SelectionException | null;
}

/** User rule 2026-12-11: 35% margin minimum after shipping/fees, 50% when possible. */
export const DEFAULT_MIN_MARGIN_PERCENT = 35;
/** Preferred margin when pricing allows it — a target, not the floor. */
export const TARGET_MARGIN_PERCENT = 50;
export const DEFAULT_MAX_SYNC_AGE_MINUTES = 1440;

export function totalCostCents(offer: SupplierOffer): number {
  return offer.costCents + offer.shippingCents;
}

export function availableStock(offer: SupplierOffer): number {
  return Math.max(0, offer.stockQuantity - (offer.reservedQuantity ?? 0));
}

/** Gross margin on the selling price, in percent, before ads. */
export function marginPercent(priceCents: number, totalCostCents: number): number {
  if (priceCents <= 0) return -100;
  return ((priceCents - totalCostCents) / priceCents) * 100;
}

function isFresh(offer: SupplierOffer, maxSyncAgeMinutes: number, now: Date): boolean {
  if (offer.syncStatus !== "ok") return false;
  if (!offer.lastSyncedAt) return false;
  const synced = new Date(offer.lastSyncedAt).getTime();
  if (Number.isNaN(synced)) return false;
  return now.getTime() - synced <= maxSyncAgeMinutes * 60_000;
}

/**
 * Score an eligible offer. Mirrors the SQL scorer, plus a cancellation
 * penalty: reliability helps, total cost hurts, slow delivery hurts, a
 * stock buffer past the order helps (capped at 50 units), and a history
 * of cancellations hurts.
 */
export function scoreOffer(
  offer: SupplierOffer,
  totalCost: number,
  available: number,
  quantity: number,
): number {
  const deliveryDays = offer.deliveryDaysMax ?? 7;
  const buffer = Math.min(Math.max(0, available - quantity), 50);
  return (
    offer.reliabilityScore -
    (totalCost / 100) * 2 -
    deliveryDays * 3 +
    buffer * 0.2 -
    offer.cancellationRate * 20
  );
}

export function selectBestSupplier(
  priceCents: number,
  offers: SupplierOffer[],
  quantity: number,
  options: SelectionOptions = {},
): SelectionResult {
  const minMargin = options.minMarginPercent ?? DEFAULT_MIN_MARGIN_PERCENT;
  const maxSyncAge = options.maxSyncAgeMinutes ?? DEFAULT_MAX_SYNC_AGE_MINUTES;
  const now = options.now ? new Date(options.now) : new Date();

  const ranked: RankedOffer[] = offers.map((offer) => {
    const total = totalCostCents(offer);
    const available = availableStock(offer);
    const margin = marginPercent(priceCents, total);
    const reasons: string[] = [];
    let eligible = true;

    if (offer.supplierStatus !== "active") {
      eligible = false;
      reasons.push(`supplier is ${offer.supplierStatus}, not active`);
    }
    if (!offer.isApproved) {
      eligible = false;
      reasons.push("supplier not approved for this product");
    }
    if (!isFresh(offer, maxSyncAge, now)) {
      eligible = false;
      reasons.push(
        offer.syncStatus === "ok"
          ? "inventory data is stale (last sync too old)"
          : `inventory sync status is ${offer.syncStatus}`,
      );
    }
    if (available < quantity) {
      eligible = false;
      reasons.push(`insufficient stock (${available} available, ${quantity} needed)`);
    }
    if (margin < minMargin) {
      eligible = false;
      reasons.push(
        `margin ${margin.toFixed(1)}% is below the ${minMargin}% floor`,
      );
    }

    const score = eligible
      ? scoreOffer(offer, total, available, quantity)
      : Number.NEGATIVE_INFINITY;

    if (eligible) {
      reasons.push(
        `total cost $${(total / 100).toFixed(2)}, delivery ${offer.deliveryDaysMin ?? "?"}–${offer.deliveryDaysMax ?? "?"} days, reliability ${offer.reliabilityScore}, margin ${margin.toFixed(1)}%`,
      );
    }

    return { offer, totalCostCents: total, availableStock: available, marginPercent: margin, score, eligible, reasons };
  });

  ranked.sort((a, b) => {
    if (a.eligible !== b.eligible) return a.eligible ? -1 : 1;
    return b.score - a.score;
  });

  const eligible = ranked.filter((r) => r.eligible);
  const selected = eligible[0] ?? null;
  const backup = eligible[1] ?? null;

  let exception: SelectionException | null = null;
  if (!selected) {
    const marginBlocked = ranked.filter((r) =>
      r.reasons.some((reason) => reason.includes("below the")),
    );
    const anyOfferFailedMarginOnly =
      marginBlocked.length > 0 &&
      ranked.every(
        (r) =>
          r.reasons.length === 1 ||
          r.reasons.every((reason) => reason.includes("below the")),
      );
    exception = {
      reason: anyOfferFailedMarginOnly ? "margin_below_floor" : "no_eligible_supplier",
      details:
        ranked.length === 0
          ? "No suppliers are mapped to this product."
          : ranked
              .map((r) => `${r.offer.supplierName}: ${r.reasons.join("; ")}`)
              .join(" | "),
    };
  }

  return { selected, backup, ranked, eligible, exception };
}
