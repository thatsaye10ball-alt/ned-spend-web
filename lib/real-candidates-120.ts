// NED SPEND — 120 real product candidates, DRAFT ONLY (2026-12-11).
// Selected from the 2026-12-11 supplier audits in lib/candidate-data.ts
// (CJdropshipping / Wholesale2B / TopDawg / Doba / Kole Imports).
// "Real" = a named product from a named supplier audit with a shown
// wholesale cost. Fields a platform hid stay null and are named as
// blockers — never guessed, never scraped, nothing published.
// Margin: verified only when shipping was shown; otherwise we record
// the maximum shipping that still clears the 35% floor at the
// proposed retail, so the candidate is approvable the moment the
// supplier confirms shipping at or under that cap.

import { RESEARCHED_CANDIDATES, type ResearchedCandidate } from "./candidate-data";
import { evaluateCandidate } from "./supplier-candidates";

export const REAL_120_QUOTAS: Record<string, number> = {
  "Home & Kitchen": 45,
  "Pet Supplies": 50,
  "Car Accessories": 25,
};

// Fees/reserves used by evaluateCandidate: 2.9% payment + 2% returns
// + 5% ad allocation = 9.9% of retail.
const FEE_RATE = 0.099;
export const MIN_MARGIN_PERCENT = 35;

export interface RealCandidate extends ResearchedCandidate {
  rank: number;
  /** 0–100 evidence score (see scoreEvidence). */
  evidenceScore: number;
  costStatus: "verified" | "hidden";
  shippingStatus: "verified" | "locked";
  stockStatus: "verified" | "unknown";
  photoPermissionStatus: "terms_confirmed_verify_per_product" | "pending";
  resalePermissionStatus: "terms_confirmed_verify_per_product" | "pending";
  /** Margin % when shipping is verified; null otherwise. */
  verifiedMarginPercent: number | null;
  /** Max shipping (cents) that still clears 35% at proposed retail. */
  maxShippingFor35Cents: number | null;
  marginStatus: "verified_clears_35" | "conditional_on_shipping_cap" | "below_floor";
  blockers: string[];
  publishReady: false;
}

function maxShipping(c: ResearchedCandidate): number | null {
  if (c.wholesaleCents == null || c.retailCents == null) return null;
  return Math.floor(c.retailCents * (1 - MIN_MARGIN_PERCENT / 100 - FEE_RATE)) - c.wholesaleCents;
}

/** Evidence score /100: cost 25, shipping 20, stock 15, photo 15,
 * resale 10, margin headroom 15. Missing evidence scores 0. */
export function scoreEvidence(c: ResearchedCandidate): number {
  let s = 0;
  if (c.wholesaleCents != null) s += 25;
  if (c.shippingCents != null) s += 20;
  if (c.stockQuantity != null && c.stockQuantity > 0) s += 15;
  if (c.photoPermissionConfirmed) s += 15;
  if (c.resalePermissionConfirmed) s += 10;
  const cap = maxShipping(c);
  if (cap != null && cap >= 0) {
    // Headroom: full marks when the shipping cap is >= $15 or the
    // verified shipping leaves >= 50% margin.
    const ev = evaluateCandidate(c);
    if (ev.marginPercent != null) s += ev.marginPercent >= 50 ? 15 : ev.marginPercent >= 35 ? 10 : 0;
    else s += cap >= 1500 ? 15 : cap >= 999 ? 12 : cap >= 500 ? 8 : 4;
  }
  // Audit red flags cost points, they do not silently pass.
  const note = (c.note ?? "").toLowerCase();
  if (note.includes("trademark")) s -= 10;
  if (note.includes("mismatch")) s -= 10;
  if (note.includes("above msrp")) s -= 8;
  if (note.includes("low stock")) s -= 5;
  return Math.max(0, Math.min(100, s));
}

function toReal(c: ResearchedCandidate, rank: number): RealCandidate {
  const ev = evaluateCandidate(c);
  const cap = maxShipping(c);
  const blockers: string[] = [];
  if (c.shippingCents == null) blockers.push(`shipping locked — must confirm ≤ $${((cap ?? 0) / 100).toFixed(2)} to clear 35%`);
  if (c.stockQuantity == null) blockers.push("stock unknown — fresh sync required");
  if (!c.photoPermissionConfirmed) blockers.push("photo permission pending written confirmation");
  else blockers.push("photo permission terms-confirmed — verify per product/MAP");
  if (!c.resalePermissionConfirmed) blockers.push("resale permission pending written confirmation");
  if (c.note) blockers.push(`audit note: ${c.note}`);
  blockers.push("admin approval + owner live approval required");
  return {
    ...c,
    rank,
    evidenceScore: scoreEvidence(c),
    costStatus: c.wholesaleCents != null ? "verified" : "hidden",
    shippingStatus: c.shippingCents != null ? "verified" : "locked",
    stockStatus: c.stockQuantity != null ? "verified" : "unknown",
    photoPermissionStatus: c.photoPermissionConfirmed
      ? "terms_confirmed_verify_per_product" : "pending",
    resalePermissionStatus: c.resalePermissionConfirmed
      ? "terms_confirmed_verify_per_product" : "pending",
    verifiedMarginPercent: ev.marginPercent,
    maxShippingFor35Cents: cap,
    marginStatus:
      ev.marginPercent != null
        ? ev.marginPercent >= MIN_MARGIN_PERCENT ? "verified_clears_35" : "below_floor"
        : cap != null && cap >= 0 ? "conditional_on_shipping_cap" : "below_floor",
    blockers,
    publishReady: false,
  };
}

function select(): RealCandidate[] {
  const eligible = RESEARCHED_CANDIDATES.filter(
    (c) =>
      c.category != null &&
      c.category in REAL_120_QUOTAS &&
      c.wholesaleCents != null &&
      c.retailCents != null &&
      (maxShipping(c) ?? -1) >= 0,
  );
  const picked: ResearchedCandidate[] = [];
  const seen = new Set<string>();
  for (const [category, quota] of Object.entries(REAL_120_QUOTAS)) {
    const pool = eligible
      .filter((c) => c.category === category)
      .sort((a, b) => scoreEvidence(b) - scoreEvidence(a) || a.name.localeCompare(b.name));
    let n = 0;
    for (const c of pool) {
      if (n >= quota) break;
      const key = `${c.supplier}|${c.name.toLowerCase()}`;
      if (seen.has(key)) continue;
      seen.add(key);
      picked.push(c);
      n++;
    }
    if (n < quota) throw new Error(`real-120: only ${n}/${quota} eligible in ${category}`);
  }
  return picked
    .sort((a, b) => scoreEvidence(b) - scoreEvidence(a) || a.name.localeCompare(b.name))
    .map((c, i) => toReal(c, i + 1));
}

export const REAL_CANDIDATES_120: RealCandidate[] = select();

export function real120Summary() {
  const by = (fn: (c: RealCandidate) => string) => {
    const out: Record<string, number> = {};
    for (const c of REAL_CANDIDATES_120) out[fn(c)] = (out[fn(c)] ?? 0) + 1;
    return out;
  };
  return {
    total: REAL_CANDIDATES_120.length,
    byCategory: by((c) => c.category ?? "?"),
    bySupplier: by((c) => c.supplier),
    costVerified: REAL_CANDIDATES_120.filter((c) => c.costStatus === "verified").length,
    shippingVerified: REAL_CANDIDATES_120.filter((c) => c.shippingStatus === "verified").length,
    stockVerified: REAL_CANDIDATES_120.filter((c) => c.stockStatus === "verified").length,
    photoTermsConfirmed: REAL_CANDIDATES_120.filter((c) => c.photoPermissionStatus !== "pending").length,
    marginVerifiedClears35: REAL_CANDIDATES_120.filter((c) => c.marginStatus === "verified_clears_35").length,
    marginConditional: REAL_CANDIDATES_120.filter((c) => c.marginStatus === "conditional_on_shipping_cap").length,
    publishReady: 0,
    avgEvidenceScore: Math.round(
      REAL_CANDIDATES_120.reduce((a, c) => a + c.evidenceScore, 0) / REAL_CANDIDATES_120.length,
    ),
  };
}
