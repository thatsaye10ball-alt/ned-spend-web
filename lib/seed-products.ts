// NED SPEND — seed catalog, PUBLIC product data only.
//
// This file is safe to import from client components: it contains NO
// supplier costs, NO supplier names, NO reliability scores, NO margin
// figures. Only what a shopper would see: retail price, contents,
// delivery estimate and available stock.
//
// Supplier costs and per-supplier offers live in
// lib/seed-supplier-offers.ts, which is server-only ("server-only") and
// is imported ONLY by server components (the admin inventory page).
// Never import that file from a "use client" component — the import will
// fail loudly, which is the point.
//
// The 6 bundles are the Dec 2026 research (workspace/proactivity/
// modnest-bundles-2026-12-06.md). Retail prices are page-verified comps.
// Stock and delivery figures are ILLUSTRATIVE placeholders from the
// seed supplier offers — NOT live supplier data. They exist so the
// storefront and detail pages can show a delivery estimate and stock
// state until a live supplier feed syncs. Treat every one as unconfirmed
// until then.
//
// Bundle contents are GENERIC equivalents sold under NED SPEND, not the
// brand-name products the retail comps were priced against.

export type SeedCategory = "Car Accessories" | "Pet Supplies" | "Home & Kitchen";

export interface SeedProduct {
  slug: string;
  name: string;
  category: SeedCategory;
  /** Retail price in dollars. */
  price: number;
  /** Sum of the individual items, in dollars (compare-at price). */
  compareAtPrice: number;
  emoji: string;
  tone: "lavender" | "mint" | "peach" | "pink" | "blue" | "sand";
  /** Real authorized-supplier photo URLs for the gallery, when
      supplied. None yet — the gallery shows the seed art plus
      clearly-marked placeholder slots until photos arrive. */
  images?: string[];
  /** Alt text parallel to images (from product_images.alt_text). */
  imageAltTexts?: string[];
  tag?: string;
  blurb: string;
  contents: string[];
  /** Warnings carried over from the research. Public-safe. */
  flags?: string[];
  /** Units available across seed suppliers (illustrative, not live). */
  availableStock: number;
  /** True only from fresh supplier sync; seed figures are unconfirmed. */
  stockConfirmed?: boolean;
  /** Fastest delivery estimate in days (illustrative, not live). */
  deliveryDaysMin: number;
  deliveryDaysMax: number;
}

export const SEED_PRODUCTS: SeedProduct[] = [
  {
    slug: "trunk-command-kit",
    name: "Trunk Command Kit",
    category: "Car Accessories",
    price: 44.99,
    compareAtPrice: 47.99,
    emoji: "🧳",
    tone: "blue",
    tag: "Best value",
    blurb: "Collapsible trunk organizer + cargo net. Keeps the trunk tidy on every trip.",
    contents: ["Collapsible trunk organizer", "Cargo net organizer"],
    availableStock: 324,
    deliveryDaysMin: 2,
    deliveryDaysMax: 4,
  },
  {
    slug: "cabin-clean-organize-kit",
    name: "Cabin Clean & Organize Kit",
    category: "Car Accessories",
    price: 39.99,
    compareAtPrice: 44.58,
    emoji: "🪑",
    tone: "mint",
    blurb: "Seat-back organizer + gap filler + interior cleaner for a tidy cabin.",
    contents: ["Seat-back organizer", "Seat gap filler", "Interior cleaner (16 oz)"],
    flags: [
      "Cleaner is a chemical — the $1.00 comp carries a 1,000-unit minimum. Confirm a low-minimum source before committing.",
    ],
    availableStock: 300,
    deliveryDaysMin: 2,
    deliveryDaysMax: 5,
  },
  {
    slug: "fur-free-home-kit",
    name: "Fur-Free Home Kit",
    category: "Pet Supplies",
    price: 39.99,
    compareAtPrice: 43.76,
    emoji: "🐾",
    tone: "sand",
    tag: "Best seller",
    blurb: "Roller + glove + brush — the fur-free home trio.",
    contents: ["Pet hair roller", "Pet hair removal glove", "Deshedding brush"],
    availableStock: 376,
    deliveryDaysMin: 2,
    deliveryDaysMax: 4,
  },
  {
    slug: "pet-car-travel-cleanup-kit",
    name: "Pet Car Travel Cleanup Kit",
    category: "Pet Supplies",
    price: 54.99,
    compareAtPrice: 61.36,
    emoji: "🚗",
    tone: "peach",
    blurb: "Seat cover + brush + stain spray for clean trips with pets.",
    contents: ["Pet car seat cover", "Slicker brush", "Pet stain remover spray"],
    flags: [
      "Stain spray is a liquid — slow/restricted from China. Use a US supplier or swap for a dry item.",
    ],
    availableStock: 255,
    deliveryDaysMin: 3,
    deliveryDaysMax: 5,
  },
  {
    slug: "seasonal-under-bed-storage-set",
    name: "Seasonal Under-Bed Storage Set",
    category: "Home & Kitchen",
    price: 41.99,
    compareAtPrice: 42.0,
    emoji: "🛏️",
    tone: "lavender",
    blurb: "Compression bags + underbed bin + closet bags for seasonal storage.",
    contents: [
      "3-pc vacuum compression bags",
      "Underbed fabric bin with lid",
      "3-pack closet storage bags",
    ],
    flags: [
      "Compression-bag seals drew complaints in the comp reviews — check quality on the sample.",
    ],
    availableStock: 304,
    deliveryDaysMin: 2,
    deliveryDaysMax: 4,
  },
  {
    slug: "closet-refresh-kit",
    name: "Closet Refresh Kit",
    category: "Home & Kitchen",
    price: 47.99,
    compareAtPrice: 48.0,
    emoji: "👕",
    tone: "pink",
    blurb: "Fabric bins + hanging organizer + drawer organizers for a closet reset.",
    contents: [
      "6-pack fabric storage bins",
      "6-shelf hanging closet organizer",
      "3-pack fabric drawer organizers",
    ],
    flags: [
      "Thin margin — if ~20% duty is charged separately it drops to ~46% and fails the 50% floor. Verify duty is included (DDP) before committing.",
    ],
    availableStock: 8,
    deliveryDaysMin: 7,
    deliveryDaysMax: 12,
  },
];

export function getSeedProduct(slug: string): SeedProduct | undefined {
  return SEED_PRODUCTS.find((p) => p.slug === slug);
}
