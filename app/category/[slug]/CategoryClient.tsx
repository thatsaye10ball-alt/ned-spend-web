// NED SPEND — category filter UI (client component).
//
// Filters over the catalog passed in from the server page:
// search (name, description, contents, category), price range,
// in-stock only, on-deal only, plus sort. Search is client-side over
// the catalog for now — Meilisearch/Algolia is the later upgrade
// (locked stack, needs a user account). Out-of-stock products show as
// unavailable and cannot be added to cart.
//
// Styling: Tailwind utilities + shared ui components (Input, Select).
// Products render with the shared components/product-card.tsx
// (Shopco-style card), and the filter panel is Shopco-style labelled
// sections. See docs/TEMPLATE_SOURCES.md.

"use client";

import { useMemo, useState } from "react";
import { filterProducts, getInventoryStatus } from "../../../lib/catalog";
import type { SeedProduct } from "../../../lib/seed-products";
import { readCart, writeCart, MAX_CART_QTY } from "../../../lib/cart";
import { toggleWishlist } from "../../../lib/wishlist";
import { Input } from "../../../components/ui/input";
import { Select } from "../../../components/ui/select";
import { ProductCard, type ProductCardData } from "../../../components/product-card";


type Sort = "featured" | "price-asc" | "price-desc" | "name";

export default function CategoryClient({
  categorySlug,
  categoryName,
  products,
}: {
  categorySlug: string;
  categoryName?: string;
  products: SeedProduct[];
}) {
  const [query, setQuery] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [onDealOnly, setOnDealOnly] = useState(false);
  const [sort, setSort] = useState<Sort>("featured");
  const [notice, setNotice] = useState("");

  const filtered = useMemo(() => {
    const min = minPrice.trim() === "" ? undefined : Number(minPrice);
    const max = maxPrice.trim() === "" ? undefined : Number(maxPrice);
    const out = filterProducts(products, {
      categorySlug,
      query,
      minPrice: min !== undefined && Number.isFinite(min) ? min : undefined,
      maxPrice: max !== undefined && Number.isFinite(max) ? max : undefined,
      inStockOnly,
      onDealOnly,
    });
    const sorted = [...out];
    if (sort === "price-asc") sorted.sort((a, b) => a.price - b.price);
    if (sort === "price-desc") sorted.sort((a, b) => b.price - a.price);
    if (sort === "name") sorted.sort((a, b) => a.name.localeCompare(b.name));
    return sorted;
  }, [products, categorySlug, query, minPrice, maxPrice, inStockOnly, onDealOnly, sort]);

  const addToCart = (slug: string, name: string) => {
    const cart = readCart();
    cart[slug] = Math.min(MAX_CART_QTY, (cart[slug] ?? 0) + 1);
    writeCart(cart);
    setNotice(`Added ${name} to your cart.`);
    setTimeout(() => setNotice(""), 2600);
  };

  return (
    <div>
      {/* Shopco-style filter panel: labelled sections (Search, Price,
          Sort, Availability) instead of one flat row of inputs. All
          filters behave exactly as before. */}
      <div
        className="my-[18px] rounded-[16px] border border-brand-line bg-white p-5 shadow-[0_1px_3px_rgba(26,63,112,0.05)]"
        role="search"
      >
        <div className="flex flex-wrap items-end gap-4">
          <label className="flex min-w-[180px] flex-1 flex-col gap-1.5 text-xs font-bold text-[#263d5c]">
            <span>Search in this category</span>
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, description or contents…"
              aria-label="Search products in this category"
            />
          </label>
          <label className="flex w-[130px] flex-col gap-1.5 text-xs font-bold text-[#263d5c]">
            <span>Min price ($)</span>
            <Input
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              inputMode="decimal"
              placeholder="0"
              aria-label="Minimum price"
            />
          </label>
          <label className="flex w-[130px] flex-col gap-1.5 text-xs font-bold text-[#263d5c]">
            <span>Max price ($)</span>
            <Input
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              inputMode="decimal"
              placeholder="100"
              aria-label="Maximum price"
            />
          </label>
          <label className="flex min-w-[180px] flex-1 flex-col gap-1.5 text-xs font-bold text-[#263d5c]">
            <span>Sort</span>
            <Select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort products">
              <option value="featured">Featured</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
              <option value="name">Name A–Z</option>
            </Select>
          </label>
        </div>
        <div className="mt-4 flex flex-wrap gap-5 border-t border-brand-line pt-4">
          <span className="text-[10px] font-extrabold uppercase tracking-[1.2px] text-[#8490a1]">Availability</span>
          <label className="flex items-center gap-2 text-xs font-bold text-[#263d5c]">
            <input type="checkbox" checked={inStockOnly} onChange={(e) => setInStockOnly(e.target.checked)} />
            In stock only
          </label>
          <label className="flex items-center gap-2 text-xs font-bold text-[#263d5c]">
            <input type="checkbox" checked={onDealOnly} onChange={(e) => setOnDealOnly(e.target.checked)} />
            On deal only
          </label>
        </div>
      </div>

      <p className="pb-1 text-xs text-[#738198]">
        {filtered.length} product{filtered.length === 1 ? "" : "s"}
        {filtered.length === 0 ? " — try clearing a filter." : ""}
      </p>

      {products.length === 0 ? (
        <div className="rounded-[20px] border border-dashed border-[#b9d2f2] bg-white px-6 py-14 text-center shadow-soft">
          <p className="m-0 font-display text-[24px] font-extrabold text-ink">{categoryName ?? "This department"} — new products on the way</p>
          <p className="mx-auto mt-2 max-w-[520px] text-[13px] leading-relaxed text-muted">We are lining up approved suppliers, authorized product photos, verified prices and US shipping before listing anything here. No placeholder products, no fake stock.</p>
          <a href="/categories" className="mt-5 inline-flex rounded-full bg-brand px-5 py-2.5 text-[13px] font-bold text-white no-underline shadow-primary">Browse departments with products</a>
        </div>
      ) : filtered.length === 0 ? (
        <p className="py-11 text-center text-[#7c899c]">No products match those filters. Try another search term or price range.</p>
      ) : (
        <div className="grid grid-cols-4 gap-5 max-[900px]:grid-cols-3 max-[640px]:grid-cols-2 max-[640px]:gap-2.5">
          {filtered.map((p) => {
            const data: ProductCardData = {
              id: p.slug,
              name: p.name,
              category: p.category,
              price: p.price,
              compareAtPrice: p.compareAtPrice,
              emoji: p.emoji,
              tone: p.tone,
              tag: p.tag,
              blurb: p.blurb,
              imageUrl: p.images?.[0],
              imageAlt: p.imageAltTexts?.[0] ?? p.name,
              availableStock: p.availableStock,
              deliveryDaysMin: p.deliveryDaysMin,
              deliveryDaysMax: p.deliveryDaysMax,
              status: getInventoryStatus(p),
            };
            return (
              <ProductCard
                key={p.slug}
                product={data}
                onAdd={(slug) => addToCart(slug, p.name)}
                onSave={() => {
                  const next = toggleWishlist(p.slug);
                  setNotice(next.includes(p.slug) ? `Saved ${p.name} — see Saved items.` : `Removed ${p.name} from saved items.`);
                  setTimeout(() => setNotice(""), 2600);
                }}
              />
            );
          })}
        </div>
      )}
      {notice && (
        <div role="status" aria-live="polite" className="fixed bottom-[76px] left-1/2 z-20 md:bottom-6 -translate-x-1/2 rounded-lg bg-[#17345d] px-5 py-3 text-xs text-white shadow-lg">
          {notice}
        </div>
      )}
    </div>
  );
}
