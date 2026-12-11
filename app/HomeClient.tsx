"use client";

// NED SPEND — homepage client shell.
//
// Receives its products as props from the server page (app/page.tsx),
// which fetches the live catalog BEFORE first render. That is the
// flicker fix: the page used to render seed products, then swap the
// whole list in after mount when fetchActiveProducts() resolved —
// prices, stock badges, sort order and the seed/live note all visibly
// changed. Now the first render already shows the final products and
// nothing swaps after mount.
//
// The cart still lives in localStorage ("ned-spend-cart"). The cart
// badge is hidden until the cart has loaded, so it never pops from 0
// to the real count after mount (the badge is absolutely positioned,
// so hiding it shifts no layout).
//
// Layout, in order: header (logo top left, search, Orders, Saved, cart,
// sign-in) → navigation (categories, Hot Offers, New Arrivals, Best
// Sellers, Help) → left sidebar (product categories) + main banner
// ("NED SPEND COLLECTION — Discover More. Spend Less.") → Deals & Offers
// → Popular Departments → New Arrivals → Best Sellers → Featured
// Collections → shop-all grid → footer (contact, shipping, returns,
// policies).
//
// Styling: Tailwind CSS (adopted 2026-12-07, locked stack) with brand
// tokens in tailwind.config.ts (brand #247DE8, white background), plus
// shadcn-style components in components/ui (Button, Badge, Input).
// Bespoke artwork (hero circles, deal card, floating tiles, cart
// drawer) still uses the custom classes in app/globals.css.
//
// Look (template rebuild 2026-12-07, see docs/TEMPLATE_SOURCES.md):
// Shopco-style centered section headers with "View all" pills and a
// hero stat row; Vercel Commerce three-item bento grid for Featured
// Collections and a slide-in cart drawer; OneStopShop-style feature
// banners. Product cards are the shared components/product-card.tsx.
// Section order is unchanged.
//
// Logo: the teddy bear is IN the logo only — public/ned-spend-logo.png
// (teddy bear + wordmark), top left in the header. No teddy-bear
// decoration anywhere else on the page.
//
// All shopping sections are populated from the product catalog
// (lib/seed-products.ts, or Supabase when configured) — never from
// hard-coded product lists:
//   Deals = products with a compare-at price above the selling price
//     (discount of at least 1%).
//   Confirmed out-of-stock products are excluded from the shopping
//     sections. Live products whose stock is merely UNCONFIRMED
//     (product_availability reads 0 when supplier feeds go stale,
//     24h default) stay visible labelled "Availability checking" —
//     hiding them zeroed every section/count on 2026-12-11 while
//     the catalog still held 6 active products.
//   Best Sellers: there is NO sales data yet, so this is NOT a sales
//     ranking. It is labelled as such and sorted deterministically by
//     available stock, highest first. Real best-seller ranking needs
//     order data.
//   New Arrivals: there are NO arrival dates yet, so this is labelled
//     as such and uses reverse catalog order. Real recency needs a
//     created_at / import date per product.
// No fake ratings, review counts, or sales numbers anywhere.

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Search, ShoppingCart, UserRound, Menu, MapPin, ChevronDown, Truck, ShieldCheck, Headphones, X, Plus, Minus, ArrowRight, Sparkles, Package, Bookmark, Flame, Trophy, LifeBuoy, LayoutGrid, ShoppingBag, Lamp } from "lucide-react";
import { SEED_PRODUCTS } from "../lib/seed-catalog";
import { getInventoryStatus, matchesQuery } from "../lib/catalog";
import { readCart, MAX_CART_QTY } from "../lib/cart";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { ProductCard, type ProductCardData } from "../components/product-card";
import { SectionHeader } from "../components/section-header";
import { BrandLogo } from "../components/brand-logo";
import { CategoryArt, CategoryChip } from "../components/category-art";
import {
  DISPLAY_CATEGORIES,
  SIDEBAR_CATEGORIES,
  type Product,
} from "../lib/storefront-products";

function discountPercent(p: Product): number {
  if (p.oldPrice <= p.price) return 0;
  return Math.round(((p.oldPrice - p.price) / p.oldPrice) * 100);
}
function isDisplayable(p: Product): boolean {
  // Exclude only confirmed-empty stock. Unconfirmed stock
  // (stockConfirmed === false, availableStock undefined) displays
  // with an "Availability checking" badge — honest, not hidden.
  return !(p.stockConfirmed && (p.availableStock ?? 0) <= 0);
}

export default function Home({ initialProducts, liveCatalog }: { initialProducts: Product[]; liveCatalog: boolean }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  // Products arrive as props from the server — they are never swapped
  // after mount, so the list, badges and sort order cannot flicker.
  const [products] = useState<Product[]>(initialProducts);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [cartLoaded, setCartLoaded] = useState(false);
  useEffect(() => { setCart(readCart()); setCartLoaded(true); }, []);
  useEffect(() => { if (!cartLoaded) return; try { localStorage.setItem("ned-spend-cart", JSON.stringify(cart)); } catch {} }, [cart, cartLoaded]);
  const [cartOpen, setCartOpen] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [savedCount, setSavedCount] = useState(0);
  const [notice, setNotice] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  // Temu-style deal discovery: price bands + sort, all from real
  // catalog prices (no invented discounts or scarcity).
  const [priceBand, setPriceBand] = useState<"all" | "under35" | "35to50" | "50to100">("all");
  const [sort, setSort] = useState<"featured" | "price-low" | "biggest-saving">("featured");
  // Search suggestions: real catalog products whose name matches what
  // the shopper typed — no invented trending terms.
  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    return products.filter((p) => p.name.toLowerCase().includes(q)).slice(0, 6);
  }, [query, products]);
  // Search matches name, description, contents and category. The
  // seed catalog carries the full text; live products (no contents
  // in the client yet) match on name, blurb and category.
  const filtered = useMemo(() => {
    const inBand = (p: Product) =>
      priceBand === "all" ? true
      : priceBand === "under35" ? p.price < 35
      : priceBand === "35to50" ? p.price >= 35 && p.price <= 50
      : p.price > 50 && p.price <= 100;
    const byCategory = (category === "All" ? products : products.filter((p) => p.category === category)).filter(inBand);
    const sorted = [...byCategory].sort((a, b) =>
      sort === "price-low" ? a.price - b.price
      : sort === "biggest-saving" ? (b.oldPrice - b.price) - (a.oldPrice - a.price)
      : 0,
    );
    if (query.trim() === "") return sorted;
    const seedById = new Map(SEED_PRODUCTS.map((s) => [s.slug, s]));
    return sorted.filter((p) => {
      const seed = seedById.get(p.id);
      const haystack = seed
        ? [seed.name, seed.blurb, seed.category, ...seed.contents].join(" ")
        : [p.name, p.blurb ?? "", p.category].join(" ");
      return matchesQuery(haystack, query);
    });
  }, [category, query, products, priceBand, sort]);
  const visibleProducts = useMemo(() => products.filter(isDisplayable), [products]);
  const hasUnconfirmedStock = visibleProducts.some((p) => p.stockConfirmed === false);
  const deals = useMemo(() => visibleProducts.filter((p) => discountPercent(p) >= 1).sort((a, b) => discountPercent(b) - discountPercent(a) || a.price - b.price), [visibleProducts]);
  // Real catalog numbers only: biggest genuine saving + price range.
  const biggestSaving = deals.reduce((m, p) => Math.max(m, p.oldPrice - p.price), 0);
  const priceRange = visibleProducts.length
    ? { min: Math.min(...visibleProducts.map((p) => p.price)), max: Math.max(...visibleProducts.map((p) => p.price)) }
    : null;
  // No sales data yet — labelled on the page, sorted by stock (highest first).
  const bestSellers = useMemo(() => [...visibleProducts].sort((a, b) => (b.availableStock ?? 0) - (a.availableStock ?? 0)), [visibleProducts]);
  // No arrival dates yet — labelled on the page, reverse catalog order.
  const newArrivals = useMemo(() => [...visibleProducts].reverse(), [visibleProducts]);
  const departments = useMemo(() => DISPLAY_CATEGORIES.map((c) => ({ ...c, count: products.filter((p) => p.category === c.supabase && isDisplayable(p)).length })), [products]);
  const collections = useMemo(() => [
    { name: "Car & Travel", blurb: "Keep the car tidy on every trip.", category: "Car Accessories", slug: "car-accessories" },
    { name: "Pet Care", blurb: "Clean trips and a fur-free home.", category: "Pet Supplies", slug: "pet-supplies" },
    { name: "Home Storage", blurb: "Seasonal storage and closet resets.", category: "Home & Kitchen", slug: "home-kitchen" },
  ].map((c) => ({ ...c, items: visibleProducts.filter((p) => p.category === c.category) })), [visibleProducts]);
  const count = Object.values(cart).reduce((a, b) => a + b, 0);
  const subtotal = products.reduce((sum, p) => sum + p.price * (cart[p.id] || 0), 0);
  const add = (id: string) => setCart((c) => ({ ...c, [id]: Math.min(MAX_CART_QTY, (c[id] || 0) + 1) }));
  const change = (id: string, n: number) => setCart((c) => ({ ...c, [id]: Math.max(0, Math.min(MAX_CART_QTY, (c[id] || 0) + n)) }));
  const showNotice = (s: string) => { setNotice(s); setTimeout(() => setNotice(""), 2600); };
  const goToCategory = (supabaseName: string) => { setCategory(supabaseName); setMobileMenu(false); document.getElementById("products")?.scrollIntoView({ behavior: "smooth" }); };
  const scrollTo = (id: string) => { setMobileMenu(false); document.getElementById(id)?.scrollIntoView({ behavior: "smooth" }); };
  const saveProduct = (id: string) => { setSavedCount((n) => n + 1); showNotice(`Saved to your list (item ${id}). Saved items list is coming soon.`); };

  const productCard = (p: Product) => {
    const data: ProductCardData = {
      id: p.id,
      name: p.name,
      category: p.category,
      price: p.price,
      compareAtPrice: p.oldPrice,
      emoji: p.emoji,
      tone: p.tone,
      tag: p.tag,
      blurb: p.blurb,
      availableStock: p.availableStock,
      deliveryDaysMin: p.deliveryDaysMin,
      deliveryDaysMax: p.deliveryDaysMax,
      status:
        p.stockConfirmed === false
          ? {
              status: "checking" as const,
              label: "Availability checking",
              detail:
                "Supplier stock sync is stale — confirming availability before checkout.",
            }
          : p.availableStock === undefined
            ? null
            : getInventoryStatus({ slug: p.id, availableStock: p.availableStock }),
    };
    return (
      <ProductCard
        key={p.id}
        product={data}
        onAdd={(id) => {
          add(id);
          showNotice("Added to your cart.");
        }}
        onSave={saveProduct}
      />
    );
  };

  return <main>
    <div className="bg-gradient-to-r from-navy via-brand-dark to-brand py-2 text-center text-xs font-semibold tracking-wide text-white">NED SPEND <span className="px-2 text-white/50">•</span> Shop More. Spend Less. <span className="px-2 text-white/50">•</span> Supplier-direct deals, tracked delivery</div>
    <header className="sticky top-0 z-20 flex h-[86px] items-center gap-6 border-b border-brand-line bg-white px-[max(32px,calc((100%-1240px)/2))] shadow-[0_2px_12px_rgba(23,63,112,0.05)] max-[900px]:gap-3.5 max-[900px]:px-5 max-[640px]:h-auto max-[640px]:min-h-[72px] max-[640px]:flex-wrap max-[640px]:gap-2.5 max-[640px]:px-3.5 max-[640px]:py-2.5">
      <button className="hidden items-center border-0 bg-transparent p-1.5 text-[#263d5c] max-[640px]:flex" aria-label="Open menu" onClick={() => setMobileMenu(!mobileMenu)}><Menu /></button>
      {/* Logo top left: teddy bear + wordmark, the only teddy bear on the page. */}
      <div className="mr-auto"><BrandLogo priority /></div>
      <div className="hidden items-center gap-1.5 whitespace-nowrap text-[#31527f] lg:flex"><MapPin size={17} /><div><small className="block text-[10px] text-[#78869a]">Deliver to</small><strong className="text-xs text-[#1d2c43]">United States</strong></div><ChevronDown size={14} /></div>
      {/* Regular Temu-style search bar: one big rounded pill, plain
          placeholder, clear button when typing, solid Search button.
          Suggestions below are real catalog matches only. */}
      <form className="relative flex h-12 flex-1 max-[640px]:order-5 max-[640px]:basis-full" role="search" onSubmit={(e) => { e.preventDefault(); setSearchFocused(false); scrollTo("products"); }}>
        <div className="flex h-full flex-1 items-center overflow-hidden rounded-full border-2 border-brand bg-white pl-4 shadow-sm transition-shadow focus-within:shadow-primary">
          <Search size={19} className="shrink-0 text-[#8490a1]" aria-hidden="true" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} onFocus={() => setSearchFocused(true)} onBlur={() => setTimeout(() => setSearchFocused(false), 150)} placeholder="Search products, brands and more" aria-label="Search products" className="h-full min-w-0 flex-1 rounded-none border-0 px-2.5 text-[15px] shadow-none focus-visible:ring-0" />
          {query && (
            <button type="button" aria-label="Clear search" onClick={() => setQuery("")} className="mr-1 grid h-7 w-7 shrink-0 place-items-center rounded-full border-0 bg-[#eef2f8] text-[#5d6e84] transition-colors hover:bg-[#dfe8f5]"><X size={14} /></button>
          )}
          <button aria-label="Search" className="flex h-full shrink-0 items-center gap-1.5 border-0 bg-brand px-5 text-sm font-bold text-white transition-colors hover:bg-brand-deep active:bg-brand-dark max-[640px]:px-4"><Search size={18} /><span className="max-[640px]:hidden">Search</span></button>
        </div>
        {searchFocused && suggestions.length > 0 && (
          <ul className="absolute inset-x-0 top-full z-30 mt-2 list-none overflow-hidden rounded-[12px] border border-brand-line bg-white p-1.5 shadow-[0_16px_34px_rgba(26,63,112,0.16)]" aria-label="Search suggestions">
            {suggestions.map((p) => (
              <li key={p.id}>
                <Link href={`/product/${p.id}`} className="flex items-center gap-3 rounded-[8px] px-2.5 py-2 text-left no-underline transition-colors hover:bg-brand-pale">
                  <span className={`mini-art ${p.tone} !h-10 !w-10 shrink-0 !text-[19px]`} aria-hidden="true">{p.emoji}</span>
                  <span className="min-w-0 flex-1">
                    <b className="block truncate text-[13px] text-[#25344c]">{p.name}</b>
                    <small className="block text-[11px] text-muted">{p.category}</small>
                  </span>
                  <strong className="text-[13px] tabular-nums text-brand">${p.price.toFixed(2)}</strong>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </form>
      <Link className="hidden items-center gap-2 rounded-xl px-2.5 py-2 text-left text-[#263d5c] no-underline transition-colors hover:bg-brand-pale lg:flex" href="/account/orders"><Package size={20} /><span><small className="block text-[10px] text-[#78869a]">Returns</small><strong className="text-xs text-[#1d2c43]">Orders</strong></span></Link>
      <button className="hidden items-center gap-2 rounded-xl border-0 bg-transparent px-2.5 py-2 text-left text-[#263d5c] transition-colors hover:bg-brand-pale lg:flex" onClick={() => showNotice("Saved items are coming soon.")}><Bookmark size={20} /><span><small className="block text-[10px] text-[#78869a]">Saved</small><strong className="text-xs text-[#1d2c43]">{savedCount > 0 ? `${savedCount} saved` : "Saved items"}</strong></span></button>
      <Link className="hidden items-center gap-2 rounded-xl px-2.5 py-2 text-left text-[#263d5c] no-underline transition-colors hover:bg-brand-pale md:flex" href="/auth/sign-in"><UserRound size={20} /><span><small className="block text-[10px] text-[#78869a]">Hello, sign in</small><strong className="text-xs text-[#1d2c43]">Account</strong></span></Link>
      <button className="relative flex items-center gap-2 rounded-xl border-0 bg-transparent px-2.5 py-2 font-bold text-[#263d5c] transition-colors hover:bg-brand-pale" onClick={() => setCartOpen(true)}><ShoppingCart size={25} />{cartLoaded && <b className="absolute -top-2 left-[15px] grid h-[19px] min-w-[19px] place-items-center rounded-full bg-[#ffb52e] text-[11px] text-[#132b50]">{count}</b>}<span className="max-[640px]:hidden">Cart</span></button>
    </header>
    {/* Amazon-style menu bar: deep navy strip, icon links, and an
        All Categories dropdown panel with designed category chips. */}
    <div className="relative z-10">
    <nav className={`flex min-h-12 items-center gap-1.5 bg-gradient-to-r from-navy via-[#123a6e] to-brand-dark px-[max(32px,calc((100%-1240px)/2))] text-[13px] font-semibold text-white shadow-[0_2px_10px_rgba(14,42,82,0.18)] max-[900px]:overflow-x-auto max-[900px]:px-3 ${mobileMenu ? "max-[640px]:flex max-[640px]:flex-wrap max-[640px]:gap-x-2 max-[640px]:gap-y-1 max-[640px]:px-3 max-[640px]:py-2" : "max-[640px]:hidden"}`} aria-label="Main navigation">
      <button aria-expanded={categoriesOpen} className="flex shrink-0 items-center gap-2 rounded-full border-0 bg-white/12 px-3.5 py-1.5 font-extrabold text-white ring-1 ring-white/25 transition-all hover:bg-white/20 active:scale-[0.98]" onClick={() => setCategoriesOpen((o) => !o)}><LayoutGrid size={17} /> All Categories <ChevronDown size={14} className={`transition-transform ${categoriesOpen ? "rotate-180" : ""}`} /></button>
      <button className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border-0 bg-transparent px-3 py-1.5 text-white/90 transition-colors hover:bg-white/12 hover:text-white active:scale-[0.98]" onClick={() => scrollTo("deals")}><Flame size={16} className="text-[#ffb52e]" /> Hot Offers</button>
      <button className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border-0 bg-transparent px-3 py-1.5 text-white/90 transition-colors hover:bg-white/12 hover:text-white active:scale-[0.98]" onClick={() => scrollTo("new-arrivals")}><Sparkles size={16} className="text-[#7db8ff]" /> New Arrivals</button>
      <button className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border-0 bg-transparent px-3 py-1.5 text-white/90 transition-colors hover:bg-white/12 hover:text-white active:scale-[0.98]" onClick={() => scrollTo("best-sellers")}><Trophy size={16} className="text-[#ffb52e]" /> Best Sellers</button>
      <button className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border-0 bg-transparent px-3 py-1.5 text-white/90 transition-colors hover:bg-white/12 hover:text-white active:scale-[0.98]" onClick={() => showNotice("Help center is coming soon.")}><LifeBuoy size={16} className="text-[#7db8ff]" /> Help</button>
      <span className="ml-auto hidden shrink-0 items-center gap-1.5 text-[11px] font-medium text-white/70 lg:flex"><Truck size={15} /> Supplier-direct delivery, tracked to your door</span>
    </nav>
    {categoriesOpen && (
      <div className="absolute inset-x-0 top-full border-b border-brand-line bg-white/98 shadow-lift backdrop-blur">
        <div className="mx-auto grid max-w-store grid-cols-4 gap-2 px-8 py-4 max-[900px]:grid-cols-2 max-[900px]:px-4">
          {departments.map((d) => (
            <Link key={d.slug} href={`/category/${d.slug}`} onClick={() => setCategoriesOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-2.5 no-underline transition-colors hover:bg-brand-pale">
              <CategoryChip slug={d.slug} size={38} />
              <span className="min-w-0">
                <b className="block truncate text-[13px] text-[#25344c]">{d.display}</b>
                <small className="block text-[11px] text-muted">{d.count === 0 ? "No products yet" : `${d.count} product${d.count === 1 ? "" : "s"}`}</small>
              </span>
            </Link>
          ))}
        </div>
      </div>
    )}
    </div>

    <div className="mx-auto grid max-w-store grid-cols-[230px_minmax(0,1fr)] gap-7 px-8 max-[900px]:grid-cols-1 max-[900px]:gap-0 max-[900px]:px-5 max-[640px]:px-3">
      <aside className="sticky top-[104px] h-fit self-start rounded-[14px] border border-brand-line bg-white p-[18px_14px] shadow-[0_1px_3px_rgba(26,63,112,0.05)] max-[900px]:hidden" aria-label="Product categories">
        <h2 className="mb-3 font-display text-[15px] font-extrabold tracking-normal text-[#142a4c]">Shop by category</h2>
        <ul className="m-0 list-none p-0">
          {SIDEBAR_CATEGORIES.map((c) => (
            <li key={c.display}>
              <button className={`flex w-full items-center gap-2 rounded-md border-0 px-2 py-2 text-left text-[13px] transition-colors active:scale-[0.99] ${category === c.supabase ? "bg-brand-soft font-bold text-brand" : "bg-transparent text-[#33445d] hover:bg-brand-pale hover:text-brand"}`} onClick={() => goToCategory(c.supabase)}>
                <CategoryChip slug={DISPLAY_CATEGORIES.find((d) => d.supabase === c.supabase)?.slug ?? "car-accessories"} size={28} /> {c.display}
                <span className="ml-auto text-[11px] text-[#8490a1]">{c.supabase === "All" ? products.length : products.filter((p) => p.category === c.supabase).length}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="mt-4 border-t border-brand-line pt-3.5 text-[11px] text-[#456184]">
          <ShieldCheck size={16} /> <b>Secure shopping</b>
          <p className="mt-1.5 leading-relaxed">Checkout will be enabled after payments are connected.</p>
        </div>
      </aside>

      <div className="min-w-0">
        <section className="relative mt-7 grid min-h-[385px] grid-cols-2 overflow-hidden rounded-[24px] border border-[#dbe7fb] bg-gradient-to-br from-[#eaf3ff] via-[#f7faff] to-[#dbeafe] px-[66px] py-[45px] shadow-[0_18px_45px_rgba(23,63,112,0.10)] max-[900px]:px-[35px] max-[900px]:py-[35px] max-[900px]:grid-cols-[1fr_0.8fr] max-[640px]:mx-0 max-[640px]:mt-4 max-[640px]:block max-[640px]:min-h-[510px] max-[640px]:px-[22px] max-[640px]:py-[27px]">
          <div className="relative z-[1]">
            <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[1.4px] text-[#4771b3]"><Sparkles size={15} /> NED SPEND COLLECTION</div>
            <h1 className="my-[18px] font-display text-[52px] font-extrabold leading-[1.08] tracking-[-2px] text-[#142a4c] max-[900px]:text-[43px] max-[640px]:text-[42px]">Discover More.<br /><em className="not-italic text-brand">Spend Less.</em></h1>
            <p className="max-w-[440px] text-sm leading-relaxed text-[#5f6f85] max-[640px]:text-[13px]">Everyday finds and bundle deals from trusted suppliers, shipped direct to your door.{priceRange ? ` ${hasUnconfirmedStock ? "Catalog prices" : "In stock now"} from $${priceRange.min.toFixed(2)} to $${priceRange.max.toFixed(2)}.` : ""}</p>
            <Button className="mt-3" onClick={() => scrollTo("products")}>Shop the collection <ArrowRight size={18} /></Button>
            <div className="mt-[26px] flex gap-[23px] text-[11px] text-[#456184]"><span className="flex items-center gap-1.5"><ShieldCheck size={16} /> Secure shopping</span><span className="flex items-center gap-1.5"><Truck size={16} /> Order tracking</span></div>
            {/* Shopco-style stat row — real catalog numbers only, no
                invented counts: products in stock, departments with
                products, and live deals. */}
            <div className="mt-[26px] flex items-center gap-5 text-[#142a4c] max-[640px]:gap-3">
              <div className="flex flex-col"><span className="font-display text-[26px] font-extrabold leading-none max-[640px]:text-[21px]">{visibleProducts.length}</span><span className="mt-1 text-[11px] text-black/60">{hasUnconfirmedStock ? "Products in catalog" : "Products in stock"}</span></div>
              <div className="h-10 w-px bg-black/10" aria-hidden="true" />
              <div className="flex flex-col"><span className="font-display text-[26px] font-extrabold leading-none max-[640px]:text-[21px]">{departments.filter((d) => d.count > 0).length}</span><span className="mt-1 text-[11px] text-black/60">Departments</span></div>
              <div className="h-10 w-px bg-black/10" aria-hidden="true" />
              <div className="flex flex-col"><span className="font-display text-[26px] font-extrabold leading-none max-[640px]:text-[21px]">{deals.length}</span><span className="mt-1 text-[11px] text-black/60">Deals live now</span></div>
            </div>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="art-dots absolute inset-0 opacity-30" />
            <div className="circle circle-one"></div><div className="circle circle-two"></div>
            <div className="deal-card">
              <span>FIND YOUR<br />NEXT FAVORITE</span>
              <span className="grid h-[92px] w-[92px] place-items-center self-center overflow-hidden rounded-[20px] bg-white shadow-[0_10px_24px_rgba(0,0,0,0.18)]">
                <Image src="/ned-spend-logo.png" alt="" width={92} height={92} className="h-full w-full object-cover" />
              </span>
              <strong>Everyday<br />discoveries</strong><small>SHOP NED SPEND</small>
            </div>
            <div className="float-item float-headphones"><Headphones size={30} strokeWidth={1.8} /></div>
            <div className="float-item float-bag"><ShoppingBag size={30} strokeWidth={1.8} /></div>
            <div className="float-item float-lamp"><Lamp size={30} strokeWidth={1.8} /></div>
          </div>
        </section>

        {/* OneStopShop-style feature banners: three honest service
            cards — delivery updates, secure shopping, help. No invented
            promises: support and tracking are labelled as coming. */}
        <section className="mx-auto mb-[58px] mt-[22px] grid grid-cols-3 gap-4 max-[640px]:mx-3 max-[640px]:mb-[42px] max-[640px]:mt-[14px] max-[640px]:grid-cols-1">
          {[
            { icon: <Truck size={28} />, title: "Delivery updates", sub: "Follow your order journey" },
            { icon: <ShieldCheck size={28} />, title: "Shopping with confidence", sub: "Secure shopping — checkout opens once payments are connected" },
            { icon: <Headphones size={28} />, title: "Here to help", sub: "Customer support is coming" },
          ].map((f) => (
            <div key={f.title} className="flex items-center gap-4 rounded-[18px] border border-brand-line bg-white p-5 shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-lift">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-brand to-brand-dark text-white shadow-primary">{f.icon}</span>
              <span><b className="block text-[13px] text-[#263d5c]">{f.title}</b><small className="mt-1 block text-[11px] leading-relaxed text-[#8490a1]">{f.sub}</small></span>
            </div>
          ))}
        </section>

        {/* Quick discovery — Temu-style deal chips. Every chip filters
            or scrolls using real catalog data; no fake trending terms. */}
        <nav className="mb-10 flex gap-2 overflow-x-auto pb-1" aria-label="Quick discovery">
          {[
            { label: "🔥 Today's Deals", action: () => scrollTo("deals") },
            { label: "Under $35", action: () => { setPriceBand("under35"); scrollTo("products"); } },
            { label: "$35–$50 deals", action: () => { setPriceBand("35to50"); scrollTo("products"); } },
            { label: "Home & Kitchen", action: () => goToCategory("Home & Kitchen") },
            { label: "Pet Supplies", action: () => goToCategory("Pet Supplies") },
            { label: "Car Accessories", action: () => goToCategory("Car Accessories") },
            { label: "New Arrivals", action: () => scrollTo("new-arrivals") },
          ].map((chip) => (
            <button key={chip.label} onClick={chip.action} className="shrink-0 rounded-full border border-[#c3d6f7] bg-white px-4 py-2 text-xs font-bold text-[#1769C2] shadow-sm transition-all hover:border-brand hover:bg-brand-pale active:scale-[0.97]">{chip.label}</button>
          ))}
        </nav>

        {/* How it works — the supplier-direct model, stated honestly:
            you order, payment is verified first, then the supplier
            ships direct to you, and tracking follows the order. No
            promise the business cannot keep: no supplier is contacted
            until payment is verified, and delivery times are the
            supplier's own estimates shown on each product. */}
        <section className="mb-12 rounded-[16px] border border-brand-line bg-white p-6 shadow-[0_1px_3px_rgba(26,63,112,0.05)]" aria-label="How NED SPEND works">
          <h2 className="m-0 text-center font-display text-[22px] font-extrabold text-[#142a4c]">How NED SPEND works</h2>
          <p className="mx-auto mt-1 max-w-[560px] text-center text-xs leading-relaxed text-muted">
            A supplier-direct marketplace — NED SPEND takes your order, the supplier handles the product, packing and shipping.
          </p>
          <div className="mt-5 grid grid-cols-4 gap-4 max-[900px]:grid-cols-2 max-[640px]:grid-cols-1">
            {[
              { step: "1", icon: <ShoppingCart size={22} />, title: "You order", sub: "Pick a bundle and check out — your cart is a shopping list until payments are connected." },
              { step: "2", icon: <ShieldCheck size={22} />, title: "Payment is verified", sub: "No supplier is contacted until your payment is confirmed. No charge, no supplier order before then." },
              { step: "3", icon: <Truck size={22} />, title: "Supplier ships direct", sub: "The best eligible supplier packs and ships your order straight to your door." },
              { step: "4", icon: <Package size={22} />, title: "Tracking to you", sub: "Follow your order from your account page, with delivery updates as the carrier reports them." },
            ].map((s) => (
              <div key={s.step} className="relative rounded-[12px] border border-brand-line bg-brand-pale p-4">
                <span className="absolute right-3 top-3 grid h-6 w-6 place-items-center rounded-full bg-brand text-[11px] font-extrabold text-white">{s.step}</span>
                <span className="grid h-11 w-11 place-items-center rounded-full bg-white text-brand shadow-[0_1px_3px_rgba(26,63,112,0.08)]">{s.icon}</span>
                <b className="mt-3 block text-[13px] text-[#142a4c]">{s.title}</b>
                <p className="m-0 mt-1 text-[11px] leading-relaxed text-muted">{s.sub}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mb-12" id="deals">
          <SectionHeader eyebrow="Deals & Offers" title="Today's Deals" sub={biggestSaving > 0 ? `Genuine discounts only — save up to $${biggestSaving.toFixed(2)} vs compare-at price.` : "Genuine discounts only — compare-at price above the selling price."} viewAllLabel="View all" onViewAll={() => scrollTo("products")} count={`${deals.length} deals`} />
          {deals.length > 0 ? <div className="scroll-row mt-6 grid grid-cols-4 gap-5 max-[900px]:grid-cols-3 max-[640px]:grid-cols-2 max-[640px]:gap-2.5">{deals.map(productCard)}</div> : <div className="mt-6 rounded-[14px] border border-dashed border-[#c3d6f7] bg-brand-pale px-6 py-11 text-center"><p className="m-0 font-display text-[17px] font-extrabold text-[#142a4c]">No deals right now</p><p className="mx-auto mt-1.5 max-w-[420px] text-xs leading-relaxed text-muted">Deals appear here when a product has a compare-at price above its selling price — no invented discounts.</p></div>}
        </section>

        <section className="mb-12" id="departments">
          <SectionHeader eyebrow="Popular Departments" title="Popular Departments" sub="Browse by department — counts are live from the catalog." />
          <div className="mt-6 grid grid-cols-4 gap-3.5 max-[900px]:grid-cols-2">
            {departments.map((d) => (
              <Link key={d.display} className="group overflow-hidden rounded-[18px] border border-brand-line bg-white text-left no-underline shadow-soft transition-all hover:-translate-y-1 hover:border-[#8ab3f5] hover:shadow-lift active:translate-y-0" href={`/category/${d.slug}`}>
                <CategoryArt slug={d.slug} iconSize={40} className="h-28 w-full" />
                <span className="flex items-center justify-between gap-2 px-4 py-3">
                  <span>
                    <b className="block text-[13px] text-[#25344c]">{d.display}</b>
                    <small className="text-[11px] text-[#8490a1]">{d.count === 0 ? "No products yet" : `${d.count} product${d.count === 1 ? "" : "s"}`}</small>
                  </span>
                  <ArrowRight size={16} className="shrink-0 text-brand transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            ))}
          </div>
        </section>

        <section className="mb-12" id="new-arrivals">
          <SectionHeader eyebrow="New Arrivals" title="New Arrivals" sub="Recently imported supplier products." viewAllLabel="View all" onViewAll={() => scrollTo("products")} count={`${newArrivals.length} products`} />
          <p className="mb-[18px] rounded-lg border border-[#dbe7fb] bg-brand-pale px-3 py-2 text-xs leading-relaxed text-muted">Seed ordering — no arrival dates exist yet, so this lists the catalog in reverse order. Real recency needs an import date per product.</p>
          <div className="scroll-row grid grid-cols-4 gap-5 max-[900px]:grid-cols-3 max-[640px]:grid-cols-2 max-[640px]:gap-2.5">{newArrivals.map(productCard)}</div>
        </section>

        <section className="mb-12" id="best-sellers">
          <SectionHeader eyebrow="Best Sellers" title="Best Sellers" sub="Highest-selling products." viewAllLabel="View all" onViewAll={() => scrollTo("products")} count={`${bestSellers.length} products`} />
          <p className="mb-[18px] rounded-lg border border-[#dbe7fb] bg-brand-pale px-3 py-2 text-xs leading-relaxed text-muted">Seed ordering — no sales data exists yet, so this is sorted by available stock, highest first, not by sales. Real best-seller ranking needs order data.</p>
          <div className="scroll-row grid grid-cols-4 gap-5 max-[900px]:grid-cols-3 max-[640px]:grid-cols-2 max-[640px]:gap-2.5">{bestSellers.map(productCard)}</div>
        </section>

        <section className="mb-12" id="collections">
          <SectionHeader eyebrow="Featured Collections" title="Featured Collections" sub="Curated product groups from the catalog." />
          {/* Vercel Commerce three-item grid pattern: one large tile
              plus two half tiles, instead of three equal cards. */}
          <div className="mt-6 grid grid-cols-1 gap-3.5 md:grid-cols-3 md:grid-rows-2">
            {collections.map((c, i) => (
              <button
                key={c.name}
                className={`group relative flex flex-col justify-end overflow-hidden rounded-[20px] border-0 p-0 text-left shadow-soft transition-all hover:-translate-y-1 hover:shadow-lift ${i === 0 ? "min-h-[260px] md:col-span-2 md:row-span-2" : "min-h-[160px]"}`}
                onClick={() => goToCategory(c.category)}
              >
                <CategoryArt slug={c.slug} iconSize={i === 0 ? 84 : 48} className="absolute inset-0 h-full w-full" />
                <span className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent" aria-hidden="true" />
                <span className={`relative flex flex-col gap-1 ${i === 0 ? "p-7" : "p-5"}`}>
                  <b className={i === 0 ? "font-display text-[26px] font-extrabold text-white" : "font-display text-[17px] font-extrabold text-white"}>{c.name}</b>
                  <span className="text-xs leading-relaxed text-white/85">{c.blurb}</span>
                  <small className="mt-1 inline-flex w-fit items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-extrabold text-[#0b4cb8]">
                    {c.items.length === 0 ? "No products yet" : `Shop ${c.items.length} product${c.items.length === 1 ? "" : "s"}`} <ArrowRight size={12} />
                  </small>
                </span>
              </button>
            ))}
          </div>
        </section>

        <section className="mb-12" id="products">
          <SectionHeader eyebrow="The Ned Spend Edit" title="Find something you love" sub="Explore popular picks across our favorite categories." count={`${filtered.length} products`} />
          {!liveCatalog && <p className="mt-3.5 rounded-lg border border-[#f5d98a] bg-[#fff8e6] px-3.5 py-2.5 text-xs leading-relaxed text-[#7a5b12]">Seed catalog — these {products.length} bundles are sample listings from Dec 2026 research. Supplier costs are not live prices, and checkout is not connected yet.</p>}
          {liveCatalog && <p className="mt-3.5 rounded-lg border border-[#f5d98a] bg-[#fff8e6] px-3.5 py-2.5 text-xs leading-relaxed text-[#7a5b12]">Live catalog — products loaded from Supabase.{hasUnconfirmedStock ? " Supplier stock sync is stale, so availability is being confirmed — products stay listed, checkout stays off until stock and payments are verified." : ""}</p>}
          <div className="flex gap-2.5 overflow-auto py-[23px]">{[{ display: "All", supabase: "All", emoji: "✦" }, ...DISPLAY_CATEGORIES].map((c) => <button key={c.display} onClick={() => setCategory(c.supabase)} className={`flex items-center gap-2 whitespace-nowrap rounded-full border px-[15px] py-2 text-xs transition-all active:scale-[0.97] ${category === c.supabase ? "border-brand bg-brand font-bold text-white shadow-primary" : "border-[#e1e9f4] bg-white text-[#4a5a70] hover:border-[#8ab3f5] hover:text-brand"}`}>{"slug" in c ? <CategoryChip slug={c.slug} size={24} /> : <LayoutGrid size={15} />}{c.display}</button>)}</div>
          <div className="mb-5 flex flex-wrap items-center gap-2">
            {([
              ["all", "All prices"],
              ["under35", "Under $35"],
              ["35to50", "$35–$50"],
              ["50to100", "$50–$100"],
            ] as const).map(([band, label]) => (
              <button key={band} onClick={() => setPriceBand(band)} aria-pressed={priceBand === band} className={`rounded-full border px-3.5 py-1.5 text-xs transition-all active:scale-[0.97] ${priceBand === band ? "border-[#1769C2] bg-[#1769C2] font-bold text-white" : "border-[#e1e9f4] bg-white text-[#4a5a70] hover:border-[#8ab3f5] hover:text-brand"}`}>{label}</button>
            ))}
            <label className="ml-auto flex items-center gap-2 text-xs font-semibold text-[#4a5a70]">
              Sort
              <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="h-9 rounded-full border border-[#e1e9f4] bg-white px-3 text-xs font-semibold text-[#25344c]" aria-label="Sort products">
                <option value="featured">Featured</option>
                <option value="price-low">Price: low to high</option>
                <option value="biggest-saving">Biggest saving</option>
              </select>
            </label>
          </div>
          <div className="grid grid-cols-4 gap-5 max-[900px]:grid-cols-3 max-[640px]:grid-cols-2 max-[640px]:gap-2.5">
            {filtered.map(productCard)}
            {filtered.length === 0 && (
              <div className="col-span-full rounded-[14px] border border-dashed border-[#c3d6f7] bg-brand-pale px-6 py-11 text-center">
                <p className="m-0 font-display text-[17px] font-extrabold text-[#142a4c]">No products match that search</p>
                <p className="mx-auto mt-1.5 max-w-[420px] text-xs leading-relaxed text-muted">Try another term or category — the catalog grows as suppliers are connected.</p>
                <Button variant="outline" className="mt-4" onClick={() => { setQuery(""); setCategory("All"); setPriceBand("all"); setSort("featured"); }}>Clear search &amp; filters</Button>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>

    <section className="mx-auto mb-[55px] flex max-w-store items-center justify-between rounded-[16px] border border-[#dbe7fb] bg-[#f1f6ff] px-[42px] py-[30px] shadow-[0_1px_3px_rgba(26,63,112,0.05)] max-[900px]:mx-5 max-[640px]:mx-3 max-[640px]:block max-[640px]:px-[23px] max-[640px]:py-[23px]"><div><span className="text-[10px] font-extrabold uppercase tracking-[1.4px] text-[#4771b3]">A LITTLE MORE GOOD IN YOUR INBOX</span><h2 className="my-2 font-display text-2xl font-extrabold text-ink max-[640px]:text-[21px]">Deals, discoveries &amp; more.</h2><p className="m-0 text-xs text-muted">Stay in the loop as NED SPEND grows.</p></div><form className="flex w-[45%] gap-2 max-[640px]:mt-[18px] max-[640px]:w-full" onSubmit={(e) => { e.preventDefault(); showNotice("Thanks! Email sign-up will be connected soon."); }}><Input type="email" required placeholder="Enter your email address" className="h-[42px] flex-1" /><Button>Join us</Button></form></section>
    <footer className="bg-gradient-to-b from-navy to-[#0a1f3f] px-[max(32px,calc((100%-1240px)/2))] py-10 text-white max-[640px]:px-4 max-[640px]:py-8">
      <div className="flex flex-wrap justify-between gap-8 max-[640px]:gap-[18px]">
        <div className="max-w-[260px]">
          <BrandLogo variant="footer" dark />
          <p className="mt-3 text-[11px] leading-relaxed text-white/60">Everyday essentials from trusted suppliers, shipped direct to your door and tracked in your account.</p>
        </div>
        <div className="flex min-w-[140px] flex-col gap-2"><b className="text-xs uppercase tracking-wide text-white">Shop</b>{DISPLAY_CATEGORIES.slice(0, 4).map((c) => <Link key={c.display} className="text-[12px] text-white/65 no-underline transition-colors hover:text-white" href={`/category/${c.slug}`}>{c.display}</Link>)}<Link className="text-[12px] text-white/65 no-underline transition-colors hover:text-white" href="/category/car-accessories">Automotive</Link><Link className="text-[12px] text-white/65 no-underline transition-colors hover:text-white" href="/">All Categories</Link></div>
        <div className="flex min-w-[140px] flex-col gap-2"><b className="text-xs uppercase tracking-wide text-white">Customer service</b><button className="border-0 bg-transparent p-0 text-left text-[12px] text-white/65 transition-colors hover:text-white" onClick={() => showNotice("Contact support is coming soon.")}>Contact us</button><button className="border-0 bg-transparent p-0 text-left text-[12px] text-white/65 transition-colors hover:text-white" onClick={() => showNotice("Shipping information will be published before launch.")}>Shipping</button><button className="border-0 bg-transparent p-0 text-left text-[12px] text-white/65 transition-colors hover:text-white" onClick={() => showNotice("Returns information will be published before launch.")}>Returns</button><button className="border-0 bg-transparent p-0 text-left text-[12px] text-white/65 transition-colors hover:text-white" onClick={() => showNotice("Help center is coming soon.")}>Help</button></div>
        <div className="flex min-w-[140px] flex-col gap-2"><b className="text-xs uppercase tracking-wide text-white">Policies</b><button className="border-0 bg-transparent p-0 text-left text-[12px] text-white/65 transition-colors hover:text-white" onClick={() => showNotice("Policies will be published before launch.")}>Privacy policy</button><button className="border-0 bg-transparent p-0 text-left text-[12px] text-white/65 transition-colors hover:text-white" onClick={() => showNotice("Policies will be published before launch.")}>Terms of service</button><button className="border-0 bg-transparent p-0 text-left text-[12px] text-white/65 transition-colors hover:text-white" onClick={() => showNotice("Policies will be published before launch.")}>Returns &amp; refunds</button><Link className="text-[12px] text-white/65 no-underline transition-colors hover:text-white" href="/seller">Seller center</Link><Link className="text-[12px] text-white/65 no-underline transition-colors hover:text-white" href="/supplier">Supplier dashboard</Link><Link className="text-[12px] text-white/65 no-underline transition-colors hover:text-white" href="/admin/inventory">Inventory (admin, seed data)</Link></div>
      </div>
      <p className="mt-8 border-t border-white/10 pt-5 text-[11px] text-white/45">© 2026 NED SPEND. All rights reserved.</p>
    </footer>
    {notice && <div className="fixed bottom-[76px] left-1/2 z-40 max-w-[calc(100vw-32px)] -translate-x-1/2 rounded-lg bg-[#17345d] px-5 py-3 text-center text-xs text-white shadow-lg md:bottom-6">{notice}</div>}
    {cartOpen && <div className="overlay" onClick={() => setCartOpen(false)}><aside className="cart-drawer" onClick={(e) => e.stopPropagation()}><div className="drawer-head"><div><small>YOUR CART</small><h2>My Cart ({count})</h2></div><button className="icon-btn" aria-label="Close cart" onClick={() => setCartOpen(false)}><X /></button></div>
      {count === 0 ? <div className="empty-cart"><span>🛍️</span><h3>Your cart is waiting</h3><p>Add something you love and it will show up here.</p><Button onClick={() => setCartOpen(false)}>Continue shopping</Button></div> : <>
        <div className="cart-items">{products.filter((p) => cart[p.id] > 0).map((p) => <div className="cart-item" key={p.id}><div className={`mini-art ${p.tone}`}>{p.emoji}</div><div className="cart-desc"><b>{p.name}</b><strong>${p.price.toFixed(2)}</strong><div className="quantity"><button aria-label={`Decrease quantity of ${p.name}`} onClick={() => change(p.id, -1)}><Minus size={13} /></button><span className="tabular-nums">{cart[p.id]}</span><button aria-label={`Increase quantity of ${p.name}`} onClick={() => change(p.id, 1)}><Plus size={13} /></button></div></div><button className="remove" onClick={() => setCart((c) => ({ ...c, [p.id]: 0 }))}>Remove</button></div>)}</div>
        <div className="cart-summary"><div><span>Subtotal</span><b>${subtotal.toFixed(2)}</b></div><small>Shipping, taxes and payment options will be calculated at checkout.</small><Link className="primary full" href="/checkout">Continue to checkout</Link></div></>}
    </aside></div>}
  </main>;
}
