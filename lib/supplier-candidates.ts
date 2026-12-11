// NED SPEND — supplier candidate intake (pure functions, server/admin
// use only — NEVER import this from a customer-facing component:
// wholesale costs, shipping costs and margins must not reach shopper
// HTML).
//
// How we get our products (user rules, 2026-12-11):
//   supplier audit -> candidate list (20 per platform) -> evaluate
//   here -> approve -> import (lib/feed-import.ts) -> smart price
//   (lib/smart-pricing.ts) -> publish -> paid order -> supplier
//   ships direct to the customer (we never touch a package) ->
//   tracking in the customer account.
//
// Candidate rules: lower-price Temu-style deals, wholesale ~$10–$35,
// retail $30–$100, margin >= 35% after shipping/fees (50% when
// possible). A candidate cannot publish until photo permission AND
// resale permission are confirmed in writing — no fake photos, ever.

import { computeRetailPrice, DEFAULT_MIN_MARGIN_PERCENT } from "./smart-pricing";

export const WHOLESALE_TARGET_MIN_CENTS = 1000; // $10
export const WHOLESALE_TARGET_MAX_CENTS = 3500; // $35
export const RETAIL_TARGET_MIN_CENTS = 3000; // $30
export const RETAIL_TARGET_MAX_CENTS = 10000; // $100

/** One product candidate from a supplier audit (e.g. CJ, TopDawg). */
export interface SupplierCandidate {
  name: string;
  /** Platform/supplier the candidate came from, e.g. "CJdropshipping". */
  supplier: string;
  supplierSku?: string;
  category?: string;
  /** Wholesale unit cost in cents. Null = hidden by the platform. */
  wholesaleCents: number | null;
  /** Per-unit shipping to the customer in cents. Null = not shown. */
  shippingCents: number | null;
  /** Warehouse location as shown, e.g. "US Warehouse". */
  warehouse?: string;
  deliveryDaysMin?: number | null;
  deliveryDaysMax?: number | null;
  stockQuantity?: number | null;
  /** Proposed retail price in cents, when the audit suggested one. */
  retailCents?: number | null;
  /** Compare-at price in cents — only a real prior/MSRP price. */
  compareAtCents?: number | null;
  /** Written commercial photo-use permission confirmed? */
  photoPermissionConfirmed: boolean;
  /** Written resale permission for NED SPEND's own website confirmed? */
  resalePermissionConfirmed: boolean;
}

export type CandidateVerdict = "approve" | "review" | "reject";

export interface CandidateEvaluation {
  verdict: CandidateVerdict;
  /** Wholesale + shipping, or null when either is hidden. */
  landedCostCents: number | null;
  /** Retail used for the margin math (proposed or smart-priced). */
  retailCents: number | null;
  /** Margin after shipping/fees/refunds, percent of retail. */
  marginPercent: number | null;
  /** True only when every publish gate passes. */
  publishReady: boolean;
  reasons: string[];
}

/**
 * Evaluate one candidate against the NED SPEND rules. Hidden prices
 * are never guessed: a candidate with hidden wholesale/shipping is
 * "review" (verify first), not approved on an estimate.
 */
export function evaluateCandidate(
  candidate: SupplierCandidate,
  options: { minMarginPercent?: number } = {},
): CandidateEvaluation {
  const minMargin = options.minMarginPercent ?? DEFAULT_MIN_MARGIN_PERCENT;
  const reasons: string[] = [];
  let verdict: CandidateVerdict = "approve";

  if (candidate.wholesaleCents == null || candidate.shippingCents == null) {
    reasons.push("wholesale/shipping hidden by the platform — verify before approving");
    return {
      verdict: "review",
      landedCostCents: null,
      retailCents: candidate.retailCents ?? null,
      marginPercent: null,
      publishReady: false,
      reasons,
    };
  }

  const landed = candidate.wholesaleCents + candidate.shippingCents;
  if (
    candidate.wholesaleCents < WHOLESALE_TARGET_MIN_CENTS ||
    candidate.wholesaleCents > WHOLESALE_TARGET_MAX_CENTS
  ) {
    reasons.push(
      `wholesale $${(candidate.wholesaleCents / 100).toFixed(2)} is outside the $10–$35 target`,
    );
    verdict = "review";
  }
  if (candidate.stockQuantity != null && candidate.stockQuantity <= 0) {
    reasons.push("out of stock at the supplier");
    verdict = "reject";
  }
  if (!candidate.warehouse) {
    reasons.push("warehouse not recorded — confirm where it ships from");
    if (verdict === "approve") verdict = "review";
  }

  // Retail: use the audit's proposed price when present, otherwise
  // smart-price it (which already enforces the margin floor).
  const retail =
    candidate.retailCents ??
    computeRetailPrice({
      costCents: candidate.wholesaleCents,
      shippingCents: candidate.shippingCents,
      minMarginPercent: minMargin,
    }).priceCents;

  if (retail < RETAIL_TARGET_MIN_CENTS || retail > RETAIL_TARGET_MAX_CENTS) {
    reasons.push(`retail $${(retail / 100).toFixed(2)} is outside the $30–$100 target`);
    if (verdict === "approve") verdict = "review";
  }

  const priced = computeRetailPrice({
    costCents: candidate.wholesaleCents,
    shippingCents: candidate.shippingCents,
    minMarginPercent: minMargin,
    competitorPriceCents: retail,
  });
  // Margin at the actual retail (not the smart-priced one).
  const fees = Math.round(retail * 0.029) + Math.round(retail * 0.02) + Math.round(retail * 0.05); // fees + returns + ad allocation
  const margin = retail > 0 ? ((retail - landed - fees) / retail) * 100 : -100;
  if (margin < minMargin) {
    reasons.push(
      `margin ${margin.toFixed(1)}% is below the ${minMargin}% floor — reprice to $${(priced.priceCents / 100).toFixed(2)} or skip`,
    );
    verdict = "reject";
  } else {
    reasons.push(`margin ${margin.toFixed(1)}% clears the ${minMargin}% floor`);
  }

  const publishReady =
    verdict === "approve" &&
    candidate.photoPermissionConfirmed &&
    candidate.resalePermissionConfirmed;
  if (!candidate.photoPermissionConfirmed) {
    reasons.push("photo permission not confirmed — cannot publish photos yet");
  }
  if (!candidate.resalePermissionConfirmed) {
    reasons.push("resale permission not confirmed — cannot publish yet");
  }

  return {
    verdict,
    landedCostCents: landed,
    retailCents: retail,
    marginPercent: margin,
    publishReady,
    reasons,
  };
}

/** URL-safe slug for a candidate name, for the importer feed. */
export function candidateSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/**
 * Map an approved candidate onto the importer feed columns
 * (lib/feed-import.ts). Costs stay in the feed/admin side only.
 */
export function candidateToFeedRow(candidate: SupplierCandidate): Record<string, string> {
  if (candidate.wholesaleCents == null || candidate.shippingCents == null) {
    throw new Error(`candidate "${candidate.name}": wholesale/shipping must be verified before import`);
  }
  return {
    product_slug: candidateSlug(candidate.name),
    supplier_name: candidate.supplier,
    supplier_sku: candidate.supplierSku ?? candidateSlug(candidate.name),
    cost_cents: String(candidate.wholesaleCents),
    shipping_cents: String(candidate.shippingCents),
    delivery_days_min: candidate.deliveryDaysMin == null ? "" : String(candidate.deliveryDaysMin),
    delivery_days_max: candidate.deliveryDaysMax == null ? "" : String(candidate.deliveryDaysMax),
    stock_quantity: String(candidate.stockQuantity ?? 0),
    warehouse: candidate.warehouse ?? "",
    retail_price_cents: candidate.retailCents == null ? "" : String(candidate.retailCents),
    is_approved: "false", // approval is a human step after import
  };
}

// ---------------------------------------------------------------------------
// Supplier scorecard + lifecycle (blueprint). A supplier moves
// Prospect -> Contacted -> Under review -> Sample -> Testing ->
// Approved, and can be Paused/Rejected at any point. Only Approved
// suppliers may receive orders, and automatic purchasing stays
// disabled until test orders, reconciliation and refunds are proven.
// ---------------------------------------------------------------------------

export type SupplierLifecycleStatus =
  | "prospect"
  | "contacted"
  | "under_review"
  | "sample"
  | "testing"
  | "approved"
  | "paused"
  | "rejected";

export interface SupplierScorecard {
  supplier: string;
  status: SupplierLifecycleStatus;
  /** 0–100 scores; null = not measured yet (never invented). */
  priceScore: number | null;
  shippingSpeedScore: number | null;
  reliabilityScore: number | null;
  cancellationRate: number | null; // 0–1
  /** Image/resale permission record. */
  imagePermission: "confirmed" | "pending" | "denied" | "unknown";
  resalePermission: "confirmed" | "pending" | "denied" | "unknown";
  /** When inventory was last synced; stale data blocks ordering. */
  lastSyncedAt: string | null;
  notes?: string;
}

const STATUS_ORDER: SupplierLifecycleStatus[] = [
  "prospect",
  "contacted",
  "under_review",
  "sample",
  "testing",
  "approved",
];

/** Can this supplier receive a (manual, payment-verified) order? */
export function supplierCanReceiveOrders(card: SupplierScorecard): boolean {
  return (
    card.status === "approved" &&
    card.imagePermission === "confirmed" &&
    card.resalePermission === "confirmed"
  );
}

/** Next lifecycle step, or null when approved/paused/rejected. */
export function nextSupplierStatus(
  status: SupplierLifecycleStatus,
): SupplierLifecycleStatus | null {
  const i = STATUS_ORDER.indexOf(status);
  if (i < 0 || i >= STATUS_ORDER.length - 1) return null;
  return STATUS_ORDER[i + 1];
}

/**
 * Import review queue: split evaluated candidates into publish-ready,
 * needs-review (hidden prices, missing permissions, out of target
 * range) and rejected (below margin floor / out of stock). Nothing
 * publishes from the queue without a human approval step.
 */
export function buildImportReviewQueue(candidates: SupplierCandidate[]): {
  publishReady: { candidate: SupplierCandidate; evaluation: CandidateEvaluation }[];
  needsReview: { candidate: SupplierCandidate; evaluation: CandidateEvaluation }[];
  rejected: { candidate: SupplierCandidate; evaluation: CandidateEvaluation }[];
} {
  const queue = {
    publishReady: [] as { candidate: SupplierCandidate; evaluation: CandidateEvaluation }[],
    needsReview: [] as { candidate: SupplierCandidate; evaluation: CandidateEvaluation }[],
    rejected: [] as { candidate: SupplierCandidate; evaluation: CandidateEvaluation }[],
  };
  for (const candidate of candidates) {
    const evaluation = evaluateCandidate(candidate);
    if (evaluation.verdict === "reject") queue.rejected.push({ candidate, evaluation });
    else if (evaluation.publishReady) queue.publishReady.push({ candidate, evaluation });
    else queue.needsReview.push({ candidate, evaluation });
  }
  return queue;
}

// ---------------------------------------------------------------------------
// Blueprint part 2 (2026-12-11): curated pilot allocation + product
// score. Launch is a curated store of ~40 pilot products, not
// thousands of random listings.
// ---------------------------------------------------------------------------

/** Pilot catalog allocation by department (sums to 40). */
export const PILOT_ALLOCATION: Record<string, number> = {
  "Home & Kitchen": 14,
  "Pet Supplies": 10,
  "Car Accessories": 8,
  "Sports & Fitness": 3,
  Accessories: 2,
  Electronics: 1,
  Clothing: 1,
  Beauty: 1,
  "Toys & Games": 0,
};

export const PILOT_TOTAL = Object.values(PILOT_ALLOCATION).reduce(
  (a, b) => a + b,
  0,
);

/**
 * Product score /100. Each component is scored up to its cap;
 * out-of-range inputs are clamped, never trusted as-is.
 * 80+ launch, 65–79 review, <65 reject. A critical issue (safety,
 * compliance, no photo/resale permission, supplier cannot fulfill)
 * overrides the score and rejects regardless of total.
 */
export interface ProductScoreInputs {
  demand: number; // /20
  profit: number; // /20
  supplier: number; // /15
  delivery: number; // /15
  quality: number; // /10
  competition: number; // /10
  photo: number; // /5
  returnCompliance: number; // /5
  criticalIssue?: string | null;
}

export interface ProductScore {
  total: number; // /100
  verdict: "launch" | "review" | "reject";
  criticalIssue: string | null;
  reasons: string[];
}

const SCORE_CAPS: [keyof Omit<ProductScoreInputs, "criticalIssue">, number][] = [
  ["demand", 20],
  ["profit", 20],
  ["supplier", 15],
  ["delivery", 15],
  ["quality", 10],
  ["competition", 10],
  ["photo", 5],
  ["returnCompliance", 5],
];

export function scoreProduct(inputs: ProductScoreInputs): ProductScore {
  const reasons: string[] = [];
  let total = 0;
  for (const [key, cap] of SCORE_CAPS) {
    const raw = inputs[key];
    const clamped = Math.max(0, Math.min(cap, Number.isFinite(raw) ? raw : 0));
    if (clamped !== raw) reasons.push(`${key} clamped to ${clamped}/${cap}`);
    total += clamped;
  }
  total = Math.round(total);
  const criticalIssue = inputs.criticalIssue?.trim() ? inputs.criticalIssue.trim() : null;
  if (criticalIssue) {
    reasons.push(`critical issue overrides score: ${criticalIssue}`);
    return { total, verdict: "reject", criticalIssue, reasons };
  }
  const verdict = total >= 80 ? "launch" : total >= 65 ? "review" : "reject";
  reasons.push(
    verdict === "launch"
      ? `score ${total}/100 — launch candidate`
      : verdict === "review"
        ? `score ${total}/100 — review before launch`
        : `score ${total}/100 — below 65, reject`,
  );
  return { total, verdict, criticalIssue: null, reasons };
}
