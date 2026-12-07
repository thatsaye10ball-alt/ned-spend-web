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
  availableStock?: number;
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
  availableStock: p.availableStock,
  deliveryDaysMin: p.deliveryDaysMin,
  deliveryDaysMax: p.deliveryDaysMax,
}));

// Locked design categories → Supabase category names (migration 0001).
// "More" expands to the remaining Supabase category, Pet Supplies.
export const DISPLAY_CATEGORIES = [
  { display: "Electronics", supabase: "Electronics & Accessories", slug: "electronics-accessories", emoji: "🎧" },
  { display: "Home", supabase: "Home & Kitchen", slug: "home-kitchen", emoji: "🏠" },
  { display: "Fashion", supabase: "Fashion & Accessories", slug: "fashion-accessories", emoji: "👟" },
  { display: "Beauty", supabase: "Beauty & Personal Care", slug: "beauty-personal-care", emoji: "✨" },
  { display: "Sports", supabase: "Sports & Fitness", slug: "sports-fitness", emoji: "🏃" },
  { display: "Toys", supabase: "Toys & Games", slug: "toys-games", emoji: "🧩" },
  { display: "Automotive", supabase: "Car Accessories", slug: "car-accessories", emoji: "🚗" },
  { display: "Pet Supplies", supabase: "Pet Supplies", slug: "pet-supplies", emoji: "🐾" },
] as const;

export const SIDEBAR_CATEGORIES = [
  { display: "All Categories", supabase: "All", emoji: "✦" },
  ...DISPLAY_CATEGORIES.slice(0, 7),
  { display: "More", supabase: "Pet Supplies", emoji: "➕" },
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
  return {
    id: r.slug,
    name: r.name,
    category,
    price: r.price_cents / 100,
    oldPrice: (r.compare_at_price_cents ?? r.price_cents) / 100,
    emoji: emojiForCategory[category] ?? "🛍️",
    tone: toneForCategory[category] ?? "blue",
    availableStock: r.available_stock,
  };
}
