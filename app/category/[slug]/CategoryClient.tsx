// NED SPEND — category filter UI (client component).
//
// Filters over the catalog passed in from the server page:
// search (name, description, contents, category), price range,
// in-stock only, on-deal only, plus sort. Search is client-side over
// the catalog for now — Meilisearch/Algolia is the later upgrade
// (locked stack, needs a user account). Out-of-stock products show as
// unavailable and cannot be added to cart.

"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { filterProducts, getInventoryStatus } from "../../../lib/catalog";
import type { SeedProduct } from "../../../lib/seed-products";
import { readCart } from "../../../lib/cart";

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
      <div className="filter-bar" role="search">
        <label className="filter-field">
          <span>Search in this category</span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, description or contents…"
            aria-label="Search products in this category"
          />
        </label>
        <label className="filter-field filter-price">
          <span>Min price ($)</span>
          <input
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            inputMode="decimal"
            placeholder="0"
            aria-label="Minimum price"
          />
        </label>
        <label className="filter-field filter-price">
          <span>Max price ($)</span>
          <input
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            inputMode="decimal"
            placeholder="100"
            aria-label="Maximum price"
          />
        </label>
        <label className="filter-field">
          <span>Sort</span>
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort products">
            <option value="featured">Featured</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
            <option value="name">Name A–Z</option>
          </select>
        </label>
        <label className="check-row">
          <input type="checkbox" checked={inStockOnly} onChange={(e) => setInStockOnly(e.target.checked)} />
          In stock only
        </label>
        <label className="check-row">
          <input type="checkbox" checked={onDealOnly} onChange={(e) => setOnDealOnly(e.target.checked)} />
          On deal only
        </label>
      </div>

      <p className="result-count">
        {filtered.length} product{filtered.length === 1 ? "" : "s"}
        {filtered.length === 0 ? " — try clearing a filter." : ""}
      </p>

      {filtered.length === 0 ? (
        <p className="empty">No products match those filters. Try another search term or price range.</p>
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
                  </div>
                  <p className={`stock-badge stock-badge--${status.status}`} title={status.detail}>
                    {status.label}
                  </p>
                  {status.status === "checking" && <p className="product-blurb">{status.detail}</p>}
                  {p.deliveryDaysMin !== undefined && (
                    <p className="product-delivery">
                      Delivery {p.deliveryDaysMin}–{p.deliveryDaysMax} days
                    </p>
                  )}
                  {status.status === "out_of_stock" ? (
                    <button className="add-button" disabled>
                      Out of stock
                    </button>
                  ) : (
                    <button className="add-button" onClick={() => addToCart(p.slug, p.name)}>
                      <Plus size={16} /> Add to cart
                    </button>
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
      {notice && <div className="toast">{notice}</div>}
    </div>
  );
}
