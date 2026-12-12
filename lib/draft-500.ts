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
import { RESEARCHED_CANDIDATES, type ResearchedCandidate } from "./candidate-data";
import { computeRetailPrice } from "./smart-pricing";

export const DRAFT_500_SUPPLIERS = ["CJdropshipping", "Printful", "Wholesale2B", "TopDawg", "Doba"] as const;

export interface Draft500Product {
  slug: string; name: string; supplier: string; category: string;
  quantity: 1 | 2 | 3; wholesaleCents: number | null; shippingCents: number | null;
  retailCents: number; marginPercent: number | null; costVerified: boolean;
  blockers: string[]; publishReady: false;
}

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const round99 = (cents: number) => Math.max(999, Math.ceil((cents - 99) / 100) * 100 + 99);

function build(c: ResearchedCandidate, quantity: 1 | 2 | 3): Draft500Product {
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
  return {
    slug: `${({ CJdropshipping: "cj", Printful: "pf", Wholesale2B: "w2b", TopDawg: "td", Doba: "db" } as Record<string, string>)[c.supplier]}-${slugify(c.name)}${quantity > 1 ? `-${quantity}pack` : ""}`,
    name: `${c.name}${suffix}`, supplier: c.supplier, category: c.category ?? "Home & Kitchen",
    quantity, wholesaleCents: wholesale, shippingCents: shipping, retailCents: retail,
    marginPercent: margin, costVerified: wholesale != null, blockers, publishReady: false,
  };
}

export const DRAFT_500: Draft500Product[] = DRAFT_500_SUPPLIERS.flatMap((supplier) => {
  const base = RESEARCHED_CANDIDATES.filter((c) => c.supplier === supplier);
  if (base.length !== 40) throw new Error(`${supplier}: expected 40 audited candidates, got ${base.length}`);
  return [...base.map((c) => build(c, 1)), ...base.map((c) => build(c, 2)), ...base.slice(0, 20).map((c) => build(c, 3))];
});

export function draft500Summary() {
  const bySupplier: Record<string, number> = {};
  for (const p of DRAFT_500) bySupplier[p.supplier] = (bySupplier[p.supplier] ?? 0) + 1;
  return {
    total: DRAFT_500.length, bySupplier,
    costVerified: DRAFT_500.filter((p) => p.costVerified).length,
    marginVerified35: DRAFT_500.filter((p) => p.marginPercent != null && p.marginPercent >= 35).length,
    publishReady: 0,
  };
}
