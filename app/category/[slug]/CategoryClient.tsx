// NED SPEND — category filter UI (client component).
//
// Filters over the catalog passed in from the server page:
// search (name, description, contents, category), price range,
// in-stock only, on-deal only, plus sort. Search is client-side over
// the catalog for now — Meilisearch/Algolia is the later upgrade
// (locked stack, needs a user account). Out-of-stock products show as
// unavailable and cannot be added to cart.
//
// Styling: Tailwind utilities + shared ui components (Input, Select,
// Button, StockBadge). The product art / info area keeps the bespoke
// design-system classes in globals.css.

"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { filterProducts, getInventoryStatus } from "../../../lib/catalog";
import type { SeedProduct } from "../../../lib/seed-products";
import { readCart } from "../../../lib/cart";
import { Button } from "../../../components/ui/button";
import { Input } from "../../../components/ui/input";
import { Select } from "../../../components/ui/select";
import { StockBadge } from "../../../components/ui/stock-badge";

const CART_KEY = "ned-spend-cart";

type Sort = "featured" | "price-asc" | "price-desc" | "name";

export default function CategoryClient({
  categorySlug,
  products,
}: {
  categorySlug: string;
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
    cart[slug] = (cart[slug] ?? 0) + 1;
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // Storage blocked — the notice still confirms the add locally.
    }
    setNotice(`Added ${name} to your cart.`);
    setTimeout(() => setNotice(""), 2600);
  };

  return (
    <div>
      <div
        className="my-[18px] flex flex-wrap items-end gap-3.5 rounded-[14px] border border-brand-line bg-white p-4 shadow-[0_1px_3px_rgba(26,63,112,0.05)]"
        role="search"
      >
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
        <label className="flex items-center gap-2 pb-2.5 text-xs font-bold text-[#263d5c]">
          <input type="checkbox" checked={inStockOnly} onChange={(e) => setInStockOnly(e.target.checked)} />
          In stock only
        </label>
        <label className="flex items-center gap-2 pb-2.5 text-xs font-bold text-[#263d5c]">
          <input type="checkbox" checked={onDealOnly} onChange={(e) => setOnDealOnly(e.target.checked)} />
          On deal only
        </label>
      </div>

      <p className="pb-1 text-xs text-[#738198]">
        {filtered.length} product{filtered.length === 1 ? "" : "s"}
        {filtered.length === 0 ? " — try clearing a filter." : ""}
      </p>

      {filtered.length === 0 ? (
        <p className="py-11 text-center text-[#7c899c]">No products match those filters. Try another search term or price range.</p>
      ) : (
        <div className="product-grid">
          {filtered.map((p) => {
            const status = getInventoryStatus(p);
            const discount =
              p.compareAtPrice > p.price
                ? Math.round(((p.compareAtPrice - p.price) / p.compareAtPrice) * 100)
                : 0;
            return (
              <article className={`product-card ${status.status === "out_of_stock" ? "out-of-stock" : ""}`} key={p.slug}>
                <div className={`product-art ${p.tone}`}>
                  {p.tag && <span className="product-tag">{p.tag}</span>}
                  {discount >= 1 && <span className="product-discount">-{discount}%</span>}
                  <span className="product-emoji">{p.emoji}</span>
                </div>
                <div className="product-info">
                  <small>{p.category}</small>
                  <h3>
                    <Link className="product-link" href={`/product/${p.slug}`}>
                      {p.name}
                    </Link>
                  </h3>
                  <p className="product-blurb">{p.blurb}</p>
                  <div className="price-row">
                    <strong>${p.price.toFixed(2)}</strong>
                    <del>${p.compareAtPrice.toFixed(2)}</del>
                    {discount >= 1 && (
                      <span className="text-[11px] font-bold text-[#1d7a3a]">
                        Save ${(p.compareAtPrice - p.price).toFixed(2)}
                      </span>
                    )}
                  </div>
                  <StockBadge info={status} className="mb-2" />
                  {status.status === "checking" && <p className="product-blurb">{status.detail}</p>}
                  {p.deliveryDaysMin !== undefined && (
                    <p className="product-delivery">
                      Delivery {p.deliveryDaysMin}–{p.deliveryDaysMax} days
                    </p>
                  )}
                  {status.status === "out_of_stock" ? (
                    <Button variant="outline" className="w-full" disabled>
                      Out of stock
                    </Button>
                  ) : (
                    <Button className="w-full" onClick={() => addToCart(p.slug, p.name)}>
                      <Plus size={16} /> Add to cart
                    </Button>
                  )}
                  <Link className="details-link" href={`/product/${p.slug}`}>
                    View details →
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
      {notice && (
        <div className="fixed bottom-6 left-1/2 z-20 -translate-x-1/2 rounded-lg bg-[#17345d] px-5 py-3 text-xs text-white shadow-lg">
          {notice}
        </div>
      )}
    </div>
  );
}
