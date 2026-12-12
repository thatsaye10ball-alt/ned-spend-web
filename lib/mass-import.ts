// NED SPEND — mass supplier import architecture (pure decision layer).
//
// Built 2026-12-11 for the unverified "8 million products" supplier
// claim (Sam). Nothing here fetches, writes, publishes, or spends.
// It plans paginated feed/API ingestion and decides, per staged row,
// whether it may ever publish. Hard gates, in order:
//   1. Supplier identity/claim verified (Sam not verified yet).
//   2. Written photo + resale permission for that supplier/product.
//   3. Known wholesale + shipping cost; retail clears the 35% floor
//      (lib/smart-pricing.ts). Unknown money stays null, never guessed.
//   4. Fresh stock (synced <= 24h, quantity > 0) and delivery estimate.
//   5. Admin approval of the staged row/batch.
//   6. Owner live approval. Until then every row is held draft/review
//      and publishAllowed is false even for otherwise-perfect rows.
// Scale rule: never load a whole catalog in memory or one request.
// Cursor/page through the source, checkpoint after every page, upsert
// in bounded batches keyed by dedupe keys, index search only from
// approved+published rows (see docs/MASS_IMPORT_8M.md).
import { computeRetailPrice, DEFAULT_MIN_MARGIN_PERCENT } from "./smart-pricing";

export const MASS_IMPORT_CLAIM = {
  claimedProducts: 8_000_000,
  source: "Sam (supplier email, unverified 2026-12-11)",
  verified: false,
} as const;

/** Bounded batch sizes: a page from the source, an upsert chunk. */
export const MAX_PAGE_SIZE = 500;
export const MAX_UPSERT_BATCH = 500;
export const STOCK_FRESH_MS = 24 * 3600_000;

export interface PaginationPlan {
  totalClaimed: number;
  pageSize: number;
  pages: number;
  upsertBatches: number;
  /** Pages one worker run may process before checkpointing/yielding. */
  pagesPerRun: number;
  runs: number;
}

/** Plan ingestion for `total` rows without ever holding them all. */
export function planPagination(
  total: number,
  pageSize = MAX_PAGE_SIZE,
  pagesPerRun = 20,
): PaginationPlan {
  const t = Math.max(0, Math.floor(total));
  const ps = Math.min(MAX_PAGE_SIZE, Math.max(1, Math.floor(pageSize)));
  const ppr = Math.max(1, Math.floor(pagesPerRun));
  const pages = Math.ceil(t / ps);
  return {
    totalClaimed: t,
    pageSize: ps,
    pages,
    upsertBatches: Math.ceil(t / MAX_UPSERT_BATCH),
    pagesPerRun: ppr,
    runs: Math.ceil(pages / ppr),
  };
}

export interface ImportCheckpoint {
  runId: string;
  supplierId: string;
  /** Opaque source cursor, or page number as string for page APIs. */
  cursor: string | null;
  pagesDone: number;
  rowsSeen: number;
  rowsStaged: number;
  rowsRejected: number;
  done: boolean;
}

/** Advance a checkpoint after one page; resume = read checkpoint. */
export function advanceCheckpoint(
  cp: ImportCheckpoint,
  page: { nextCursor: string | null; rowsSeen: number; rowsStaged: number; rowsRejected: number },
): ImportCheckpoint {
  return {
    ...cp,
    cursor: page.nextCursor,
    pagesDone: cp.pagesDone + 1,
    rowsSeen: cp.rowsSeen + page.rowsSeen,
    rowsStaged: cp.rowsStaged + page.rowsStaged,
    rowsRejected: cp.rowsRejected + page.rowsRejected,
    done: page.nextCursor === null,
  };
}

/** Exponential backoff with cap for 429/5xx; caller adds jitter. */
export function retryDelayMs(attempt: number, retryAfterMs?: number | null): number {
  if (retryAfterMs != null && retryAfterMs > 0) return Math.min(retryAfterMs, 300_000);
  return Math.min(1000 * 2 ** Math.max(0, attempt), 60_000);
}

/** Split any iterable batch into bounded upsert chunks. */
export function chunk<T>(items: readonly T[], size = MAX_UPSERT_BATCH): T[][] {
  const s = Math.min(MAX_UPSERT_BATCH, Math.max(1, Math.floor(size)));
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += s) out.push(items.slice(i, i + s));
  return out;
}

// ---------------------------------------------------------------- dedupe
const norm = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");

export interface StagedProduct {
  supplierId: string;
  supplierSku: string | null;
  gtin: string | null; // UPC/EAN when the feed provides one
  title: string;
  brand: string | null;
  category: string | null;
  wholesaleCents: number | null;
  shippingCents: number | null;
  stockQuantity: number | null;
  stockSyncedAt: string | null; // ISO timestamp of last stock sync
  deliveryDaysMax: number | null;
  imageUrls: string[];
  photoPermissionConfirmed: boolean;
  resalePermissionConfirmed: boolean;
}

/**
 * Dedupe keys, strongest first. Same supplier+SKU = same offer
 * (upsert). Same GTIN across suppliers = same product, multiple
 * offers (supplier selection picks). Title+brand fingerprint is a
 * review-queue hint only — never auto-merge on it.
 */
export function dedupeKeys(p: StagedProduct): {
  offerKey: string | null;
  productKey: string | null;
  fingerprint: string;
} {
  return {
    offerKey: p.supplierSku ? `${p.supplierId}|${norm(p.supplierSku)}` : null,
    productKey: p.gtin && /^\d{8,14}$/.test(p.gtin.replace(/[\s-]/g, ""))
      ? `gtin|${p.gtin.replace(/[\s-]/g, "")}` : null,
    fingerprint: `${norm(p.brand ?? "")}|${norm(p.title)}`,
  };
}

/** In-batch dedupe: first row per offerKey wins; rest counted. */
export function dedupeBatch(rows: readonly StagedProduct[]): {
  unique: StagedProduct[];
  duplicates: number;
  noSku: number;
} {
  const seen = new Set<string>();
  const unique: StagedProduct[] = [];
  let duplicates = 0;
  let noSku = 0;
  for (const r of rows) {
    const { offerKey } = dedupeKeys(r);
    if (!offerKey) { noSku++; unique.push(r); continue; }
    if (seen.has(offerKey)) { duplicates++; continue; }
    seen.add(offerKey);
    unique.push(r);
  }
  return { unique, duplicates, noSku };
}

// ------------------------------------------------------------------ gates
export type StageStatus = "rejected" | "needs_review" | "ready_held";
export interface StageDecision {
  status: StageStatus;
  /** True only when every gate incl. owner live approval passes. */
  publishAllowed: boolean;
  suggestedRetailCents: number | null;
  marginPercent: number | null;
  blockers: string[];
}

export interface PublishGates {
  supplierVerified: boolean; // Sam claim/identity verified in writing
  adminApproved: boolean;
  ownerLiveApproved: boolean; // explicit owner "go live" for this batch
  now?: number;
}

/**
 * Decide one staged row. `ready_held` = passes product gates but is
 * still held draft until supplier verification + admin + owner live
 * approval. Nothing publishes from staging by itself.
 */
export function evaluateStaged(p: StagedProduct, gates: PublishGates): StageDecision {
  const now = gates.now ?? Date.now();
  const blockers: string[] = [];
  let rejected = false;

  if (!p.title.trim()) { blockers.push("missing title"); rejected = true; }
  if (!p.supplierSku) blockers.push("missing supplier SKU — cannot dedupe/upsert safely");
  if (!p.photoPermissionConfirmed) blockers.push("photo permission unconfirmed");
  if (!p.resalePermissionConfirmed) blockers.push("resale permission unconfirmed");
  if (p.imageUrls.length === 0 || !p.imageUrls.every((u) => u.startsWith("https://")))
    blockers.push("no authorized https product image");
  if (p.wholesaleCents == null || p.shippingCents == null)
    blockers.push("wholesale/shipping unknown — never guessed");
  if (p.deliveryDaysMax == null) blockers.push("delivery estimate unknown");

  const synced = p.stockSyncedAt ? Date.parse(p.stockSyncedAt) : NaN;
  const fresh = Number.isFinite(synced) && now - synced <= STOCK_FRESH_MS;
  if (!fresh || (p.stockQuantity ?? 0) <= 0)
    blockers.push("stock stale/unknown/zero — checkout blocked");

  let suggestedRetailCents: number | null = null;
  let marginPercent: number | null = null;
  if (p.wholesaleCents != null && p.shippingCents != null) {
    const priced = computeRetailPrice({
      costCents: p.wholesaleCents,
      shippingCents: p.shippingCents,
      minMarginPercent: DEFAULT_MIN_MARGIN_PERCENT,
    });
    suggestedRetailCents = priced.priceCents;
    marginPercent = priced.marginPercent;
    if (marginPercent < DEFAULT_MIN_MARGIN_PERCENT)
      blockers.push(`margin ${marginPercent.toFixed(1)}% below 35% floor`);
  }

  const productReady = !rejected && blockers.length === 0;
  if (!gates.supplierVerified) blockers.push("supplier claim unverified (Sam)");
  if (!gates.adminApproved) blockers.push("admin approval required");
  if (!gates.ownerLiveApproved) blockers.push("owner live approval required — no live yet");

  return {
    status: rejected ? "rejected" : productReady ? "ready_held" : "needs_review",
    publishAllowed: productReady && gates.supplierVerified
      && gates.adminApproved && gates.ownerLiveApproved,
    suggestedRetailCents,
    marginPercent,
    blockers,
  };
}

// ------------------------------------------------------------- search doc
export interface SearchDoc {
  offerKey: string;
  title: string;
  brand: string | null;
  category: string | null;
  priceCents: number;
  imageUrl: string;
}
/**
 * Search/index document — built ONLY for publish-allowed rows, and
 * never carries supplier cost, supplier name, or margin.
 */
export function toSearchDoc(
  p: StagedProduct,
  decision: StageDecision,
): SearchDoc | null {
  const { offerKey } = dedupeKeys(p);
  if (!decision.publishAllowed || !offerKey || decision.suggestedRetailCents == null)
    return null;
  return {
    offerKey,
    title: p.title.trim(),
    brand: p.brand,
    category: p.category,
    priceCents: decision.suggestedRetailCents,
    imageUrl: p.imageUrls[0],
  };
}

/** Rough capacity math for the claim — planning numbers, not a quote. */
export function capacityEstimate(total = MASS_IMPORT_CLAIM.claimedProducts) {
  const plan = planPagination(total);
  // ~1.5 KB staged row + indexes; images stay remote (authorized URLs)
  // until permission + CDN decision, so no image bytes counted.
  const stagingGb = (total * 1536) / 1e9;
  return {
    ...plan,
    stagingGb: Math.round(stagingGb * 10) / 10,
    note: "Exceeds Supabase/Vercel free tiers; needs paid DB + external worker before any real 8M ingest. Pilot first (40 → 1k → 10k), publish only approved rows.",
  };
}
