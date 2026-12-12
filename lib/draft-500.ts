// NED SPEND — 500-product Ploy draft (100 per supplier), 2026-12-11.
// SERVER/ADMIN ONLY (costs/margins). Built from the 200 audited real
// candidates (40 each CJ/Printful/Wholesale2B/TopDawg/Doba): each base
// candidate + a 2-pack/variant draft + 3-pack/variant drafts for the
// first 20 per supplier = 100 per supplier. Bundle/variant costs are
// arithmetic from audited unit costs (never invented products); every
// row stays DRAFT with named blockers — bundle/variant availability,
// photo/resale permission, fresh stock and admin approval must be
// confirmed before publish. Syncee free = browse-only/no API, so the
// fifth 100 is Doba (Syncee import pending feed/export from Sam).
//
// SCALING RANK (2026-12-11, user: "500 high scaling product"): every row
// is scored /100 from evidence on file only — demand Lists where the
// audit recorded it (unknown demand scores low, never invented),
// verified margin, US shipping evidence, known stock, and a small/light
// name heuristic (labelled heuristic, not verified weight). Rank 1 =
// highest scaling priority. Pilot 100 = greedy top-ranked unique base
// products (no two pilot rows share a base product), so the pilot is
// 100 distinct products, not bundle duplicates. Ranking does not make
// anything publish-ready: publishReady stays false for all 500.
import { RESEARCHED_CANDIDATES, type ResearchedCandidate } from "./candidate-data";
import { computeRetailPrice } from "./smart-pricing";

export const DRAFT_500_SUPPLIERS = ["CJdropshipping", "Printful", "Wholesale2B", "TopDawg", "Doba"] as const;

export interface ScalingBreakdown {
  demand: number; margin: number; usShipping: number; stock: number; smallLight: number; penalties: number;
}

export interface Draft500Product {
  slug: string; name: string; supplier: string; category: string;
  quantity: 1 | 2 | 3; wholesaleCents: number | null; shippingCents: number | null;
  retailCents: number; marginPercent: number | null; costVerified: boolean;
  blockers: string[]; publishReady: false;
  /** Audit stock for the base product; null = unknown, fresh sync required. */
  stockQuantity: number | null;
  warehouse: string | null;
  /** CJ "Lists" demand signal when the audit recorded it; else null (unknown). */
  demandLists: number | null;
  scalingScore: number; scalingRank: number; pilot100: boolean;
  scalingBreakdown: ScalingBreakdown; scalingReasons: string[];
}

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const round99 = (cents: number) => Math.max(999, Math.ceil((cents - 99) / 100) * 100 + 99);
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const round1 = (n: number) => Math.round(n * 10) / 10;

// Name-based size heuristic ONLY (no verified weights on file): bulky
// words predict expensive/fragile shipping; small/light words predict
// cheap, scalable fulfillment. Never presented as measured data.
const BULKY = /\b(bed|tree|wardrobe|mattress|mixer|sofa|couch|40l|20l|3\.5l|2\.5l|stairs|ramp|kennel|crate|fountain|feeder \+|dispenser 3|storage container|shelving|rack organizer|closet)\b/i;
const SMALL_LIGHT = /\b(brush|organizer|hangers|scratcher|mount|charger|hook|bag|mat|toy|ball|leash|harness|collar|tray|holder|light|strip|shade|umbrella|cap|hat|tee|tote|gloves|socks|cloth|towel|sponge|filter|cover|case|pouch|scrubber|chopper|peeler|gadget)\b/i;
const RED_FLAG = /trademark|vevor|brand|mismatch|low stock|verify variant|verify sku/i;

function score(c: ResearchedCandidate, quantity: 1 | 2 | 3, margin: number | null, retail: number) {
  const reasons: string[] = [];
  // Demand /25 — only recorded evidence counts.
  const listsMatch = c.note?.match(/([\d,]+) Lists/);
  const demandLists = listsMatch ? Number(listsMatch[1].replace(/,/g, "")) : null;
  let demand: number;
  if (demandLists != null) {
    demand = clamp(8 + Math.log10(demandLists) * 5, 8, 25);
    reasons.push(`demand: ${demandLists.toLocaleString()} Lists at audit`);
  } else if (/bestseller/i.test(c.note ?? "")) {
    demand = 15; reasons.push("demand: bestseller at audit (no Lists count on file)");
  } else {
    demand = 5; reasons.push("demand: unknown — no Lists/sales signal on file");
  }
  // Margin /25 — verified margin scores full; locked shipping gets
  // partial credit from wholesale headroom only, never a guessed margin.
  let marginScore: number;
  if (margin != null) {
    marginScore = clamp(10 + (margin - 35) * 0.5, 0, 25);
    reasons.push(`margin: ${margin}% verified`);
  } else if (c.wholesaleCents != null) {
    const headroom = 1 - (c.wholesaleCents * quantity) / retail;
    marginScore = clamp(headroom * 18, 0, 12);
    reasons.push("margin: unverified — shipping locked, headroom only");
  } else {
    marginScore = 0; reasons.push("margin: unverified — cost hidden");
  }
  // US shipping /20 — warehouse + verified shipping evidence.
  let usShipping: number;
  if (c.supplier === "CJdropshipping" && c.shippingCents === 0) {
    usShipping = 20; reasons.push("US shipping: US warehouse, $0 shipping verified");
  } else if (c.supplier === "Printful") {
    usShipping = 14; reasons.push("US shipping: Printful US fulfillment, paid shipping known, slower (6–21d)");
  } else if (c.shippingCents != null) {
    usShipping = 12; reasons.push("US shipping: shipping known, warehouse to confirm");
  } else {
    usShipping = 7; reasons.push("US shipping: US ships-from shown, exact shipping locked");
  }
  // Stock /15 — known depth scales; unknown needs fresh sync.
  const stockQty = c.stockQuantity ?? null;
  let stock: number;
  if (stockQty != null) {
    stock = stockQty >= 500 ? 15 : stockQty >= 200 ? 13 : stockQty >= 100 ? 11 : stockQty >= 50 ? 9 : stockQty > 0 ? 6 : 0;
    reasons.push(`stock: ${stockQty} at audit (fresh sync still required)`);
  } else if (c.supplier === "Printful") {
    stock = 8; reasons.push("stock: print-on-demand, no inventory cap shown");
  } else {
    stock = 3; reasons.push("stock: unknown — fresh sync required");
  }
  // Small/light + category priority + single-unit scalability /15.
  let smallLight = 7;
  if (SMALL_LIGHT.test(c.name)) { smallLight += 3; reasons.push("size: small/light name heuristic"); }
  if (BULKY.test(c.name)) { smallLight -= 5; reasons.push("size: bulky name heuristic — shipping/returns risk"); }
  if (["Home & Kitchen", "Pet Supplies", "Car Accessories"].includes(c.category ?? "")) smallLight += 2;
  if (quantity === 1) smallLight += 3;
  smallLight = clamp(smallLight, 0, 15);
  // Penalties: unconfirmed bundles and audit red flags.
  let penalties = 0;
  if (quantity === 2) { penalties -= 6; reasons.push("penalty: 2-pack bundle unconfirmed"); }
  if (quantity === 3) { penalties -= 10; reasons.push("penalty: 3-pack bundle unconfirmed"); }
  if (RED_FLAG.test(c.note ?? "")) { penalties -= 5; reasons.push(`penalty: audit flag — ${c.note}`); }
  if (!c.photoPermissionConfirmed) penalties -= 2;
  const breakdown: ScalingBreakdown = {
    demand: round1(demand), margin: round1(marginScore), usShipping,
    stock, smallLight, penalties,
  };
  const total = round1(clamp(demand + marginScore + usShipping + stock + smallLight + penalties, 0, 100));
  return { total, breakdown, reasons, demandLists };
}

type Unranked = Omit<Draft500Product, "scalingRank" | "pilot100">;

function build(c: ResearchedCandidate, quantity: 1 | 2 | 3): Unranked {
  const wholesale = c.wholesaleCents == null ? null : c.wholesaleCents * quantity;
  // Conservative: shipping per unit until supplier confirms combined shipping.
  const shipping = c.shippingCents == null ? null : c.shippingCents * quantity;
  let retail: number; let margin: number | null = null;
  if (wholesale != null && shipping != null) {
    const priced = computeRetailPrice({ costCents: wholesale, shippingCents: shipping, minMarginPercent: 35 });
    retail = Math.max(priced.priceCents, round99((c.retailCents ?? 0) * (quantity === 1 ? 1 : quantity === 2 ? 1.8 : 2.55)));
    margin = Math.round(((retail * (1 - 0.029 - 0.02 - 0.05) - wholesale - shipping) / retail) * 1000) / 10;
  } else {
    retail = round99((c.retailCents ?? 3999) * (quantity === 1 ? 1 : quantity === 2 ? 1.8 : 2.55));
  }
  const blockers = [
    ...(quantity > 1 ? [`confirm supplier sells/ships ${quantity}-pack bundle or variant at derived cost`] : []),
    ...(wholesale == null ? ["wholesale cost hidden on free tier — verify"] : []),
    ...(shipping == null ? ["shipping hidden on free tier — verify (35% margin unverified)"] : []),
    ...(!c.photoPermissionConfirmed ? ["photo permission pending written confirmation"] : ["verify photo permission per product/MAP"]),
    ...(!c.resalePermissionConfirmed ? ["resale permission pending written confirmation"] : []),
    "fresh stock sync required", "admin + owner approval required",
  ];
  const suffix = quantity === 1 ? "" : c.supplier === "Printful" ? ` — Variant ${quantity}` : ` — ${quantity}-Pack`;
  const s = score(c, quantity, margin, retail);
  return {
    slug: `${({ CJdropshipping: "cj", Printful: "pf", Wholesale2B: "w2b", TopDawg: "td", Doba: "db" } as Record<string, string>)[c.supplier]}-${slugify(c.name)}${quantity > 1 ? `-${quantity}pack` : ""}`,
    name: `${c.name}${suffix}`, supplier: c.supplier, category: c.category ?? "Home & Kitchen",
    quantity, wholesaleCents: wholesale, shippingCents: shipping, retailCents: retail,
    marginPercent: margin, costVerified: wholesale != null, blockers, publishReady: false,
    stockQuantity: c.stockQuantity ?? null, warehouse: c.warehouse ?? null,
    demandLists: s.demandLists, scalingScore: s.total,
    scalingBreakdown: s.breakdown, scalingReasons: s.reasons,
  };
}

const UNRANKED: Unranked[] = DRAFT_500_SUPPLIERS.flatMap((supplier) => {
  const base = RESEARCHED_CANDIDATES.filter((c) => c.supplier === supplier);
  if (base.length !== 40) throw new Error(`${supplier}: expected 40 audited candidates, got ${base.length}`);
  return [...base.map((c) => build(c, 1)), ...base.map((c) => build(c, 2)), ...base.slice(0, 20).map((c) => build(c, 3))];
});

/** All 500 in scaling-rank order (rank 1 first). */
export const DRAFT_500: Draft500Product[] = (() => {
  const sorted = [...UNRANKED].sort((a, b) =>
    b.scalingScore - a.scalingScore ||
    (b.marginPercent ?? -1) - (a.marginPercent ?? -1) ||
    (b.stockQuantity ?? -1) - (a.stockQuantity ?? -1) ||
    a.slug.localeCompare(b.slug));
  // Pilot 100: greedy by rank, one row per base product (supplier+base slug).
  const pilotSlugs = new Set<string>();
  const pilotBases = new Set<string>();
  for (const p of sorted) {
    if (pilotSlugs.size >= 100) break;
    const baseKey = p.slug.replace(/-[23]pack$/, "");
    if (pilotBases.has(baseKey)) continue;
    pilotBases.add(baseKey);
    pilotSlugs.add(p.slug);
  }
  return sorted.map((p, i) => ({ ...p, scalingRank: i + 1, pilot100: pilotSlugs.has(p.slug) }));
})();

export const PILOT_100: Draft500Product[] = DRAFT_500.filter((p) => p.pilot100);

export function draft500Summary() {
  const bySupplier: Record<string, number> = {};
  for (const p of DRAFT_500) bySupplier[p.supplier] = (bySupplier[p.supplier] ?? 0) + 1;
  const pilotBySupplier: Record<string, number> = {};
  const pilotByCategory: Record<string, number> = {};
  for (const p of PILOT_100) {
    pilotBySupplier[p.supplier] = (pilotBySupplier[p.supplier] ?? 0) + 1;
    pilotByCategory[p.category] = (pilotByCategory[p.category] ?? 0) + 1;
  }
  return {
    total: DRAFT_500.length, bySupplier,
    costVerified: DRAFT_500.filter((p) => p.costVerified).length,
    marginVerified35: DRAFT_500.filter((p) => p.marginPercent != null && p.marginPercent >= 35).length,
    publishReady: 0,
    pilot100: PILOT_100.length, pilotBySupplier, pilotByCategory,
    pilotMarginVerified35: PILOT_100.filter((p) => p.marginPercent != null && p.marginPercent >= 35).length,
    pilotStockKnown: PILOT_100.filter((p) => p.stockQuantity != null).length,
    topScore: DRAFT_500[0]?.scalingScore ?? 0,
    pilotCutoffScore: PILOT_100[PILOT_100.length - 1]?.scalingScore ?? 0,
  };
}
