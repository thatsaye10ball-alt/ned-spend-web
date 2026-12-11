// NED SPEND — shared product catalog helpers (PUBLIC data only).
//
// Client-safe: this file contains NO supplier costs, NO supplier names
// beyond the public seed-supplier labels used for sync status, NO
// reliability scores and NO margin figures. It is the single source of
// truth for the 8 Supabase categories (migration 0001), client-side
// search/filtering (Meilisearch/Algolia is the later upgrade — see
// README), and the inventory status shown on cards and detail pages.
//
// Inventory status (user rule: never sell on stale/unreliable stock
// without flagging it — flag stale data, never pretend it is live):
//   out_of_stock  — availableStock <= 0. Cannot be added to cart.
//   checking      — a supplier feed for this product is stale or in
//                   error, so the stock figure may have moved. The
//                   product still shows its last-known stock, labelled
//                   "Availability checking", with the reason named.
//   low_stock     — availableStock > 0 and < 10.
//   available     — availableStock >= 10 and feeds fresh.
// Sync status per product is derived from the seed supplier offers
// (worst feed wins): cabin-clean has a 3-day-old stale feed, pet-car
// has a feed in error; the other four bundles' feeds are fresh. The
// order engine drops stale/error offers when it picks a supplier, so
// "checking" is a warning, not a block — and checkout is disabled
// anyway until payments land. No seed product is currently out of
// stock, so that state is implemented and tested, not visible yet.

import { SEED_PRODUCTS, type SeedProduct } from "./seed-products";

export interface CatalogCategory {
  slug: string;
  /** Department name shown to shoppers. */
  name: string;
  display: string;
  emoji: string;
  subtitle: string;
  /** Supabase/seed category that supplies products, if any yet. */
  catalogName?: string;
}

// Nine storefront departments. Supabase currently seeds eight
// catalog groups; Clothing maps to Fashion & Accessories while
// Accessories is an honest coming-soon department until approved
// supplier products are assigned to it (never padded with fakes).
export const CATEGORIES: CatalogCategory[] = [
  { slug: "home-kitchen", name: "Home & Kitchen", display: "Home & Kitchen", emoji: "🏠", subtitle: "Organization, storage and everyday home finds", catalogName: "Home & Kitchen" },
  { slug: "pet-supplies", name: "Pet Supplies", display: "Pet Supplies", emoji: "🐾", subtitle: "Travel, grooming, feeding and cleanup essentials", catalogName: "Pet Supplies" },
  { slug: "car-accessories", name: "Car Accessories", display: "Car Accessories", emoji: "🚗", subtitle: "Organizers, cleaning and interior convenience", catalogName: "Car Accessories" },
  { slug: "sports-fitness", name: "Sports & Fitness", display: "Sports & Fitness", emoji: "🏃", subtitle: "Training, recovery and outdoor gear", catalogName: "Sports & Fitness" },
  { slug: "clothing", name: "Clothing", display: "Clothing", emoji: "👕", subtitle: "Everyday clothing and NED SPEND merch", catalogName: "Fashion & Accessories" },
  { slug: "accessories", name: "Accessories", display: "Accessories", emoji: "👜", subtitle: "Bags, hats and everyday carry" },
  { slug: "electronics-accessories", name: "Electronics", display: "Electronics", emoji: "🎧", subtitle: "Low-risk gadgets and useful accessories", catalogName: "Electronics & Accessories" },
  { slug: "beauty-personal-care", name: "Beauty", display: "Beauty", emoji: "✨", subtitle: "Personal-care essentials, carefully vetted", catalogName: "Beauty & Personal Care" },
  { slug: "toys-games", name: "Toys & Games", display: "Toys & Games", emoji: "🧩", subtitle: "Games and fun finds for later launch", catalogName: "Toys & Games" },
];

export function getCategoryBySlug(slug: string): CatalogCategory | undefined {
  // Legacy combined Fashion URL now lands on Clothing.
  if (slug === "fashion-accessories") slug = "clothing";
  return CATEGORIES.find((c) => c.slug === slug);
}

export function categorySlugForProduct(product: SeedProduct): string {
  const found = CATEGORIES.find((c) => c.catalogName === product.category);
  return found ? found.slug : "home-kitchen";
}

/** Worst supplier-feed sync state per seed product (from the seed offers). */
export type SyncState = "ok" | "stale" | "error" | "never";

const PRODUCT_SYNC_STATE: Record<string, SyncState> = {
  "trunk-command-kit": "ok",
  "cabin-clean-organize-kit": "stale",
  "fur-free-home-kit": "ok",
  "pet-car-travel-cleanup-kit": "error",
  "seasonal-under-bed-storage-set": "ok",
  "closet-refresh-kit": "ok",
};

export function getSyncState(slug: string): SyncState {
  return PRODUCT_SYNC_STATE[slug] ?? "never";
}

export type InventoryStatus = "available" | "low_stock" | "out_of_stock" | "checking";

export interface InventoryStatusInfo {
  status: InventoryStatus;
  /** Short label shown on cards and detail pages. */
  label: string;
  /** Plain-language reason, shown where there is room for it. */
  detail: string;
}

export function getInventoryStatus(product: Pick<SeedProduct, "slug" | "availableStock" | "stockConfirmed">): InventoryStatusInfo {
  const sync = getSyncState(product.slug);
  if (product.availableStock <= 0 && product.stockConfirmed !== false) {
    return { status: "out_of_stock", label: "Out of stock", detail: "No units available from any supplier right now." };
  }
  if (product.stockConfirmed === false) {
    return { status: "checking", label: "Availability checking", detail: "Stock is unconfirmed until the supplier feed syncs — no stock count is shown." };
  }
  if (sync === "stale") {
    return {
      status: "checking",
      label: "Availability checking",
      detail: "One supplier feed for this product is stale (last sync 3 days ago) — stock may have changed.",
    };
  }
  if (sync === "error") {
    return {
      status: "checking",
      label: "Availability checking",
      detail: "One supplier feed for this product reported a sync error — stock may have changed.",
    };
  }
  if (sync === "never") {
    return {
      status: "checking",
      label: "Availability checking",
      detail: "No supplier feed has synced for this product yet — stock is unconfirmed.",
    };
  }
  if (product.availableStock < 10) {
    return {
      status: "low_stock",
      label: `Low stock — only ${product.availableStock} left`,
      detail: `Only ${product.availableStock} units available across suppliers.`,
    };
  }
  return {
    status: "available",
    label: "Available",
    detail: `${product.availableStock} in stock.`,
  };
}

/** True when every term in the query appears in the haystack (case-insensitive). */
export function matchesQuery(haystack: string, query: string): boolean {
  const terms = query.toLowerCase().split(/\s+/).map((t) => t.trim()).filter(Boolean);
  if (terms.length === 0) return true;
  const hay = haystack.toLowerCase();
  return terms.every((t) => hay.includes(t));
}

/** Client-side search: every term must match name, blurb, contents or category. */
export function searchProducts(products: SeedProduct[], query: string): SeedProduct[] {
  return products.filter((p) => {
    const haystack = [p.name, p.blurb, p.category, ...p.contents].join(" ");
    return matchesQuery(haystack, query);
  });
}

export interface ProductFilters {
  categorySlug?: string;
  query?: string;
  minPrice?: number;
  maxPrice?: number;
  inStockOnly?: boolean;
  onDealOnly?: boolean;
}

export function filterProducts(products: SeedProduct[], filters: ProductFilters): SeedProduct[] {
  let out = products;
  if (filters.categorySlug) {
    out = out.filter((p) => categorySlugForProduct(p) === filters.categorySlug);
  }
  if (filters.query) out = searchProducts(out, filters.query);
  if (filters.minPrice !== undefined) out = out.filter((p) => p.price >= (filters.minPrice as number));
  if (filters.maxPrice !== undefined) out = out.filter((p) => p.price <= (filters.maxPrice as number));
  if (filters.inStockOnly) out = out.filter((p) => p.availableStock > 0);
  if (filters.onDealOnly) out = out.filter((p) => p.compareAtPrice > p.price);
  return out;
}

export function isOnDeal(product: SeedProduct): boolean {
  return product.compareAtPrice > product.price;
}

// ---------------------------------------------------------------------------
// Supplier summary — PUBLIC-SAFE only (no costs, no reliability scores).
// Derived from the seed supplier offers: which products each seed
// supplier maps to, total stock across those mappings, and the worst
// feed sync state. Used by the supplier dashboard (/supplier).
// ---------------------------------------------------------------------------

export interface SupplierMapping {
  productSlug: string;
  productName: string;
  stockQuantity: number;
  syncState: SyncState;
}

export interface SupplierSummary {
  name: string;
  integrationType: "manual" | "csv" | "api";
  status: "active" | "pending" | "paused";
  mappings: SupplierMapping[];
  totalStock: number;
  worstSync: SyncState;
}

const STOCK_BY_SUPPLIER: Record<string, Record<string, number>> = {
  "Seed Supplier A": {
    "trunk-command-kit": 120,
    "cabin-clean-organize-kit": 120,
    "fur-free-home-kit": 150,
    "pet-car-travel-cleanup-kit": 90,
    "seasonal-under-bed-storage-set": 110,
    "closet-refresh-kit": 5,
  },
  "Seed Supplier B": {
    "trunk-command-kit": 4,
    "cabin-clean-organize-kit": 0,
    "fur-free-home-kit": 6,
    "pet-car-travel-cleanup-kit": 5,
    "seasonal-under-bed-storage-set": 4,
    "closet-refresh-kit": 3,
  },
  "Seed Supplier C": {
    "trunk-command-kit": 200,
    "cabin-clean-organize-kit": 180,
    "fur-free-home-kit": 220,
    "pet-car-travel-cleanup-kit": 160,
    "seasonal-under-bed-storage-set": 190,
    "closet-refresh-kit": 0,
  },
};

const SYNC_BY_SUPPLIER: Record<string, Record<string, SyncState>> = {
  "Seed Supplier A": {
    "trunk-command-kit": "ok",
    "cabin-clean-organize-kit": "ok",
    "fur-free-home-kit": "ok",
    "pet-car-travel-cleanup-kit": "ok",
    "seasonal-under-bed-storage-set": "ok",
    "closet-refresh-kit": "ok",
  },
  "Seed Supplier B": {
    "trunk-command-kit": "ok",
    "cabin-clean-organize-kit": "ok",
    "fur-free-home-kit": "ok",
    "pet-car-travel-cleanup-kit": "ok",
    "seasonal-under-bed-storage-set": "ok",
    "closet-refresh-kit": "ok",
  },
  "Seed Supplier C": {
    "trunk-command-kit": "ok",
    "cabin-clean-organize-kit": "stale",
    "fur-free-home-kit": "ok",
    "pet-car-travel-cleanup-kit": "error",
    "seasonal-under-bed-storage-set": "ok",
    "closet-refresh-kit": "ok",
  },
};

function worstSync(states: SyncState[]): SyncState {
  if (states.includes("error")) return "error";
  if (states.includes("stale")) return "stale";
  if (states.includes("never")) return "never";
  return "ok";
}

export function getSupplierSummaries(): SupplierSummary[] {
  return Object.keys(STOCK_BY_SUPPLIER).map((name) => {
    const mappings: SupplierMapping[] = SEED_PRODUCTS.map((p) => ({
      productSlug: p.slug,
      productName: p.name,
      stockQuantity: STOCK_BY_SUPPLIER[name][p.slug] ?? 0,
      syncState: SYNC_BY_SUPPLIER[name][p.slug] ?? "never",
    }));
    const totalStock = mappings.reduce((sum, m) => sum + m.stockQuantity, 0);
    return {
      name,
      integrationType: "manual",
      status: "active",
      mappings,
      totalStock,
      worstSync: worstSync(mappings.map((m) => m.syncState)),
    };
  });
}
