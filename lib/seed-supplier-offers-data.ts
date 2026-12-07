// NED SPEND — seed supplier offers DATA (no server-only guard here).
//
// DO NOT import this file from a client component. Import the wrapper
// lib/seed-supplier-offers.ts instead — it re-exports this file after
// importing "server-only", so a client import fails at build time.
// Node scripts (sync/fulfil workers) import this data file directly.
//
// Supplier costs are AliExpress/Alibaba SINGLE-UNIT prices from the Dec
// 2026 research, BEFORE shipping and duty unless a shipping figure is
// shown — NOT verified live prices, some were estimates. Stock, delivery
// and reliability figures are ILLUSTRATIVE PLACEHOLDERS.

import type { SupplierOffer } from "./supplier-selection";

export interface SeedSupplierData {
  slug: string;
  /** Researched supplier cost for the whole bundle, in cents, excl. shipping/duty. */
  supplierCostCents: number;
  /** Margin on supplier cost only, before shipping/duty/ads, in percent. */
  researchMarginPercent: number;
  offers: SupplierOffer[];
}

const HOURS_AGO = (h: number) => new Date(Date.now() - h * 60 * 60 * 1000).toISOString();
const DAYS_AGO = (d: number) => new Date(Date.now() - d * 24 * 60 * 60 * 1000).toISOString();

function offer(
  id: string,
  supplierId: string,
  supplierName: string,
  costCents: number,
  shippingCents: number,
  deliveryDaysMin: number,
  deliveryDaysMax: number,
  stockQuantity: number,
  reliabilityScore: number,
  cancellationRate: number,
  extra: Partial<SupplierOffer> = {},
): SupplierOffer {
  return {
    id,
    supplierId,
    supplierName,
    costCents,
    shippingCents,
    deliveryDaysMin,
    deliveryDaysMax,
    stockQuantity,
    reservedQuantity: 0,
    lastSyncedAt: HOURS_AGO(2),
    syncStatus: "ok",
    reliabilityScore,
    cancellationRate,
    isApproved: true,
    supplierStatus: "active",
    ...extra,
  };
}

export const SEED_SUPPLIERS = [
  { id: "seed-supplier-a", name: "Seed Supplier A" },
  { id: "seed-supplier-b", name: "Seed Supplier B" },
  { id: "seed-supplier-c", name: "Seed Supplier C" },
] as const;

export const SEED_SUPPLIER_DATA: SeedSupplierData[] = [
  {
    slug: "trunk-command-kit",
    supplierCostCents: 916,
    researchMarginPercent: 79.6,
    offers: [
      offer("trunk-a", "seed-supplier-a", "Seed Supplier A", 916, 0, 7, 12, 120, 82, 0.04),
      offer("trunk-b", "seed-supplier-b", "Seed Supplier B", 780, 150, 8, 14, 4, 68, 0.12),
      offer("trunk-c", "seed-supplier-c", "Seed Supplier C", 1050, 100, 2, 4, 200, 94, 0.01),
    ],
  },
  {
    slug: "cabin-clean-organize-kit",
    supplierCostCents: 561,
    researchMarginPercent: 86.0,
    offers: [
      offer("cabin-a", "seed-supplier-a", "Seed Supplier A", 561, 0, 7, 12, 120, 82, 0.04),
      offer("cabin-b", "seed-supplier-b", "Seed Supplier B", 480, 100, 9, 15, 0, 65, 0.15),
      offer("cabin-c", "seed-supplier-c", "Seed Supplier C", 640, 100, 2, 5, 180, 93, 0.02, {
        lastSyncedAt: DAYS_AGO(3),
        syncStatus: "stale",
      }),
    ],
  },
  {
    slug: "fur-free-home-kit",
    supplierCostCents: 780,
    researchMarginPercent: 80.5,
    offers: [
      offer("fur-a", "seed-supplier-a", "Seed Supplier A", 780, 0, 7, 12, 150, 84, 0.03),
      offer("fur-b", "seed-supplier-b", "Seed Supplier B", 660, 120, 8, 14, 6, 70, 0.1),
      offer("fur-c", "seed-supplier-c", "Seed Supplier C", 890, 80, 2, 4, 220, 95, 0.01),
    ],
  },
  {
    slug: "pet-car-travel-cleanup-kit",
    supplierCostCents: 1505,
    researchMarginPercent: 72.6,
    offers: [
      offer("petcar-a", "seed-supplier-a", "Seed Supplier A", 1505, 0, 7, 12, 90, 83, 0.04),
      offer("petcar-b", "seed-supplier-b", "Seed Supplier B", 1320, 200, 9, 15, 5, 69, 0.11),
      offer("petcar-c", "seed-supplier-c", "Seed Supplier C", 1700, 100, 3, 5, 160, 93, 0.02, {
        lastSyncedAt: HOURS_AGO(5),
        syncStatus: "error",
      }),
    ],
  },
  {
    slug: "seasonal-under-bed-storage-set",
    supplierCostCents: 1312,
    researchMarginPercent: 68.8,
    offers: [
      offer("underbed-a", "seed-supplier-a", "Seed Supplier A", 1312, 0, 7, 12, 110, 81, 0.05),
      offer("underbed-b", "seed-supplier-b", "Seed Supplier B", 1150, 150, 8, 14, 4, 67, 0.13),
      offer("underbed-c", "seed-supplier-c", "Seed Supplier C", 1490, 90, 2, 4, 190, 94, 0.01),
    ],
  },
  {
    slug: "closet-refresh-kit",
    supplierCostCents: 2139,
    researchMarginPercent: 55.4,
    offers: [
      offer("closet-a", "seed-supplier-a", "Seed Supplier A", 2139, 0, 7, 12, 5, 82, 0.04),
      offer("closet-b", "seed-supplier-b", "Seed Supplier B", 1950, 100, 9, 14, 3, 70, 0.1),
      offer("closet-c", "seed-supplier-c", "Seed Supplier C", 2460, 200, 2, 4, 0, 94, 0.01),
    ],
  },
];

export function getSeedSupplierData(slug: string): SeedSupplierData | undefined {
  return SEED_SUPPLIER_DATA.find((d) => d.slug === slug);
}
