// Merge live Supabase rows with seed detail so category/product pages
// show the same catalog as the homepage. Live price wins; seed detail
// (contents, delivery estimate) fills gaps for the 6 seed bundles.
// A future published product with no seed entry still renders (empty
// contents, no invented delivery/stock) instead of 404ing.
import { SEED_PRODUCTS, type SeedProduct } from "./seed-products";
import type { LiveProductRow } from "./supabase";
import { emojiForCategory, toneForCategory } from "./storefront-products";
import { normalizeProductImages } from "./product-images";

export function mergeLiveCatalog(rows: LiveProductRow[] | null): SeedProduct[] {
  if (!rows) return SEED_PRODUCTS.map((p) => ({ ...p, stockConfirmed: false }));
  return rows.map((r) => {
    const seed = SEED_PRODUCTS.find((p) => p.slug === r.slug);
    const category = (r.categories?.name ?? seed?.category ?? "Home & Kitchen") as SeedProduct["category"];
    const liveImages = normalizeProductImages(r.product_images, r.name);
    const images = liveImages.length > 0 ? liveImages.map((i) => i.src) : seed?.images;
    const imageAltTexts = liveImages.length > 0 ? liveImages.map((i) => i.alt) : seed?.imageAltTexts;
    if (seed) {
      return { ...seed, name: r.name, category, images, imageAltTexts, price: r.price_cents / 100,
        compareAtPrice: (r.compare_at_price_cents ?? r.price_cents) / 100,
        availableStock: r.available_stock !== undefined && r.available_stock > 0 ? r.available_stock : seed.availableStock,
        // product_availability only counts fresh-sync offers, so a
        // positive figure is confirmed; 0/missing stays unconfirmed
        // and the seed figure is never shown or sold against.
        stockConfirmed: r.available_stock !== undefined && r.available_stock > 0 };
    }
    return { slug: r.slug, name: r.name, category, price: r.price_cents / 100,
      compareAtPrice: (r.compare_at_price_cents ?? r.price_cents) / 100,
      emoji: emojiForCategory[category] ?? "🛍️",
      tone: (toneForCategory[category] ?? "blue") as SeedProduct["tone"],
      blurb: r.description ?? "Supplier-direct product. Full details confirmed at listing.",
      contents: [], images, imageAltTexts, availableStock: r.available_stock ?? 0, stockConfirmed: (r.available_stock ?? 0) > 0,
      deliveryDaysMin: 0, deliveryDaysMax: 0 };
  });
}
