// NED SPEND — seed catalog (public product data only).
//
// Backwards-compatible re-export of lib/seed-products.ts. This file
// intentionally contains NO supplier costs, supplier names, reliability
// scores or margin figures — those moved to lib/seed-supplier-offers.ts,
// which is server-only ("server-only") and must never be imported from a
// "use client" component. The old version of this file mixed the two, and
// the built homepage JavaScript shipped supplier names and cost figures
// to every visitor. That leak is fixed by this split (audit 2026-12-07).

export { SEED_PRODUCTS, getSeedProduct } from "./seed-products";
export type { SeedProduct, SeedCategory } from "./seed-products";
