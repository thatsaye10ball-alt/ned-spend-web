// NED SPEND — storefront product shape and catalog mapping (server-safe).
//
// Shared by the server page components (which fetch the live catalog
// before first render, so the page never flickers from seed products to
// live products after mount) and the client components (which render
// the products they are handed). Pure data — no "use client", no DOM.
//
// Seed catalog: the 6 researched bundles (see lib/seed-catalog.ts). No fake
// ratings or review counts — bundles have none until real customers review
// them. When Supabase is configured and holds active products, those
// replace the seed list; until then the seed list is what shoppers see.

import { SEED_PRODUCTS } from "./seed-catalog";
import type { LiveProductRow } from "./supabase";
import { normalizeProductImages, type ProductImage } from "./product-images";

export type Product = {
  id: string;
  name: string;
  category: string;
  price: number;
  oldPrice: number;
  tag?: string;
  emoji: string;
  tone: string;
  blurb?: string;
  /** Authorized supplier photos from product_images; empty = labelled illustration. */
  images?: ProductImage[];
  imageUrl?: string;
  imageAlt?: string;
  availableStock?: number;
  /**
   * True only when availableStock comes from a fresh supplier sync.
   * The product_availability view returns 0 both for genuinely empty
   * stock AND when every supplier feed is stale (sync older than the
   * supplier's max age, 24h by default) — it cannot distinguish the
   * two. So a live 0 is "stock unconfirmed", never proof of empty:
   * the product stays in the catalog labelled "Availability
   * checking" instead of vanishing from every homepage section
   * (the 2026-12-11 zero-count bug: seed sync aged past 24h, all 6
   * live products read 0, homepage showed 0/0/0 while the shop grid
   * still listed 6). Checkout/order paths still require confirmed
   * stock; display does not invent it.
   */
  stockConfirmed?: boolean;
  deliveryDaysMin?: number;
  deliveryDaysMax?: number;
};

export const seedProducts: Product[] = SEED_PRODUCTS.map((p) => ({
  id: p.slug,
  name: p.name,
  category: p.category,
  price: p.price,
  oldPrice: p.compareAtPrice,
  tag: p.tag,
  emoji: p.emoji,
  tone: p.tone,
  blurb: p.blurb,
  images: (p.images ?? []).map((src, i) => ({ src, alt: p.imageAltTexts?.[i] ?? p.name })),
  imageUrl: p.images?.[0],
  imageAlt: p.imageAltTexts?.[0] ?? p.name,
  availableStock: undefined,
  stockConfirmed: false, // seed stock is illustrative until supplier sync
  deliveryDaysMin: p.deliveryDaysMin,
  deliveryDaysMax: p.deliveryDaysMax,
}));

// Blueprint category priority (2026-12-11): Home & Kitchen, Pet,
// Car, Sports/Fitness, Accessories/Clothing, Electronics gadgets,
// then Beauty and Toys.
export const DISPLAY_CATEGORIES = [
  { display: "Home & Kitchen", supabase: "Home & Kitchen", slug: "home-kitchen", subtitle: "Kitchen, storage, decor", emoji: "🏠" },
  { display: "Pet Supplies", supabase: "Pet Supplies", slug: "pet-supplies", subtitle: "Pet accessories and essentials", emoji: "🐾" },
  { display: "Car Accessories", supabase: "Car Accessories", slug: "car-accessories", subtitle: "Organizers, cleaning, convenience", emoji: "🚗" },
  { display: "Sports & Fitness", supabase: "Sports & Fitness", slug: "sports-fitness", subtitle: "Training and outdoor gear", emoji: "🏃" },
  { display: "Clothing", supabase: "Fashion & Accessories", slug: "clothing", subtitle: "Clothing and NED SPEND merch", emoji: "👕" },
  { display: "Accessories", supabase: "Accessories", slug: "accessories", subtitle: "Bags, hats, everyday carry", emoji: "👜" },
  { display: "Electronics", supabase: "Electronics & Accessories", slug: "electronics-accessories", subtitle: "Gadgets, accessories, audio", emoji: "🎧" },
  { display: "Beauty", supabase: "Beauty & Personal Care", slug: "beauty-personal-care", subtitle: "Skincare, personal care", emoji: "✨" },
  { display: "Toys & Games", supabase: "Toys & Games", slug: "toys-games", subtitle: "Games and fun finds", emoji: "🧩" },
] as const;

export const SIDEBAR_CATEGORIES = [
  { display: "All Categories", supabase: "All", emoji: "✦" },
  ...DISPLAY_CATEGORIES,
];

export const toneForCategory: Record<string, string> = {
  "Car Accessories": "blue",
  "Pet Supplies": "sand",
  "Home & Kitchen": "lavender",
  "Electronics & Accessories": "blue",
  "Fashion & Accessories": "peach",
  "Beauty & Personal Care": "pink",
  "Sports & Fitness": "mint",
  "Toys & Games": "lavender",
};

export const emojiForCategory: Record<string, string> = {
  "Car Accessories": "🚗",
  "Pet Supplies": "🐾",
  "Home & Kitchen": "🏠",
  "Electronics & Accessories": "🎧",
  "Fashion & Accessories": "👟",
  "Beauty & Personal Care": "✨",
  "Sports & Fitness": "🏃",
  "Toys & Games": "🧩",
};

/**
 * Map one live Supabase product row to the storefront Product shape.
 * Same mapping the homepage used to apply client-side after mount;
 * now the server applies it before first render, so what the shopper
 * sees first is already the final product list.
 */
export function mapLiveRowToProduct(r: LiveProductRow): Product {
  const category = r.categories?.name ?? "Home & Kitchen";
  const images = normalizeProductImages(r.product_images, r.name);
  return {
    id: r.slug,
    name: r.name,
    category,
    price: r.price_cents / 100,
    oldPrice: (r.compare_at_price_cents ?? r.price_cents) / 100,
    blurb: r.description ?? undefined,
    images,
    imageUrl: images[0]?.src,
    imageAlt: images[0]?.alt,
    emoji: emojiForCategory[category] ?? "🛍️",
    tone: toneForCategory[category] ?? "blue",
    // Only a positive fresh-sync figure is confirmed stock. 0 or
    // missing means unconfirmed (stale feed or genuinely empty —
    // the view cannot tell), so expose no stock number at all.
    availableStock:
      r.available_stock !== undefined && r.available_stock > 0
        ? r.available_stock
        : undefined,
    stockConfirmed:
      r.available_stock !== undefined && r.available_stock > 0,
  };
}
