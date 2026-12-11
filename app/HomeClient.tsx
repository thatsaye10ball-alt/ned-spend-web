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
import { Search, ShoppingCart, UserRound, Menu, MapPin, ChevronDown, Truck, ShieldCheck, X, Plus, Minus, ArrowRight, Package, Bookmark, LayoutGrid, ShoppingBag, Zap, BadgeCheck, RotateCcw } from "lucide-react";
import { SEED_PRODUCTS } from "../lib/seed-catalog";
import { getInventoryStatus, matchesQuery } from "../lib/catalog";
import { readCart, MAX_CART_QTY } from "../lib/cart";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { ProductCard, type ProductCardData } from "../components/product-card";
import { SectionHeader } from "../components/section-header";
import { BrandLogo } from "../components/brand-logo";
import { CategoryArt, CategoryChip } from "../components/category-art";
import { ProductArt } from "../components/product-art";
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
    <div className="bg-navy py-1.5 text-center text-[11px] font-semibold tracking-wide text-white">Shop More. Spend Less. <span className="px-1.5 text-white/40">|</span> Supplier-direct deals with tracked delivery</div>
    <header className="sticky top-0 z-20 flex h-[72px] items-center gap-5 border-b border-brand-line bg-white px-[max(16px,calc((100%-1280px)/2))] max-[900px]:gap-3 max-[640px]:h-auto max-[640px]:min-h-[64px] max-[640px]:flex-wrap max-[640px]:gap-2 max-[640px]:px-3 max-[640px]:py-2">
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
                  <span className="h-10 w-12 shrink-0 overflow-hidden rounded-md border border-brand-line" aria-hidden="true"><ProductArt category={p.category} className="h-full w-full" /></span>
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
    <nav className={`flex min-h-[44px] items-center gap-1 border-b border-brand-line bg-white px-[max(16px,calc((100%-1280px)/2))] text-[13px] font-semibold text-ink max-[900px]:overflow-x-auto max-[900px]:px-3 ${mobileMenu ? "max-[640px]:flex max-[640px]:flex-wrap max-[640px]:gap-x-1 max-[640px]:px-3 max-[640px]:py-2" : "max-[640px]:hidden"}`} aria-label="Main navigation">
      <button aria-expanded={categoriesOpen} className="flex shrink-0 items-center gap-2 self-stretch border-0 bg-brand px-4 font-bold text-white transition-colors hover:bg-brand-deep active:scale-[0.99]" onClick={() => setCategoriesOpen((o) => !o)}><LayoutGrid size={16} /> Browse Categories <ChevronDown size={14} className={`transition-transform ${categoriesOpen ? "rotate-180" : ""}`} /></button>
      <button className="shrink-0 whitespace-nowrap border-0 bg-transparent px-3 py-2 text-brand-deep transition-colors hover:text-brand" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>Home</button>
      <button className="shrink-0 whitespace-nowrap border-0 bg-transparent px-3 py-2 transition-colors hover:text-brand-deep" onClick={() => scrollTo("products")}>Shop</button>
      <button className="flex shrink-0 items-center gap-1 whitespace-nowrap border-0 bg-transparent px-3 py-2 transition-colors hover:text-brand-deep" onClick={() => scrollTo("deals")}><Zap size={14} className="text-[#e62e04]" fill="#e62e04" /> Deals</button>
      <button className="shrink-0 whitespace-nowrap border-0 bg-transparent px-3 py-2 transition-colors hover:text-brand-deep" onClick={() => scrollTo("new-arrivals")}>New Arrivals</button>
      <button className="shrink-0 whitespace-nowrap border-0 bg-transparent px-3 py-2 transition-colors hover:text-brand-deep" onClick={() => scrollTo("best-sellers")}>Best Sellers</button>
      <Link className="shrink-0 whitespace-nowrap px-3 py-2 text-ink no-underline transition-colors hover:text-brand-deep" href="/account/orders">Track Order</Link>
      <button className="shrink-0 whitespace-nowrap border-0 bg-transparent px-3 py-2 transition-colors hover:text-brand-deep" onClick={() => showNotice("Contact support is coming soon.")}>Contact Us</button>
      <span className="ml-auto hidden shrink-0 items-center gap-1.5 text-[11px] font-medium text-muted xl:flex"><Truck size={15} className="text-brand-deep" /> Supplier-direct delivery, tracked to your door</span>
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

    <div className="mx-auto grid max-w-store grid-cols-[216px_minmax(0,1fr)] items-start gap-3 px-4 pb-4 pt-3 max-[900px]:grid-cols-1 max-[640px]:px-2">
      <aside className="sticky top-[128px] overflow-hidden rounded-[10px] border border-brand-line bg-white max-[900px]:hidden" aria-label="Product categories">
        <h2 className="m-0 flex items-center gap-2 bg-brand px-3.5 py-2.5 text-[13px] font-bold text-white"><Menu size={15} /> Browse Categories</h2>
        <ul className="m-0 list-none p-1.5">
          {SIDEBAR_CATEGORIES.map((c) => (
            <li key={c.display}>
              <button className={`flex w-full items-center gap-2.5 rounded-md border-0 px-2 py-[7px] text-left text-[13px] transition-colors active:scale-[0.99] ${category === c.supabase ? "bg-brand-soft font-bold text-brand-deep" : "bg-transparent text-[#33445d] hover:bg-brand-pale hover:text-brand-deep"}`} onClick={() => goToCategory(c.supabase)}>
                <CategoryChip slug={DISPLAY_CATEGORIES.find((d) => d.supabase === c.supabase)?.slug ?? "car-accessories"} size={26} /> {c.display}
                <span className="ml-auto text-[11px] tabular-nums text-[#9aa7ba]">{c.supabase === "All" ? products.length : products.filter((p) => p.category === c.supabase).length}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="border-t border-brand-line px-3.5 py-3 text-[11px] leading-relaxed text-muted">
          <span className="flex items-center gap-1.5 font-bold text-ink"><ShieldCheck size={15} className="text-brand-deep" /> Secure shopping</span>
          Checkout opens once payments are connected. No supplier order before payment is verified.
        </div>
      </aside>

      <div className="min-w-0"> 
        {/* Hero — reference-template layout: copy left, real catalog
            product tiles right, trust strip underneath. Prices and
            discounts on the tiles are the catalog's own; illustration
            tiles are labelled on the cards themselves. */}
        <section className="overflow-hidden rounded-[10px] border border-brand-line bg-gradient-to-br from-[#eaf2fd] via-white to-[#dcebfb]">
          <div className="grid grid-cols-[1.05fr_0.95fr] items-center gap-4 px-8 py-7 max-[900px]:px-5 max-[640px]:grid-cols-1 max-[640px]:px-4 max-[640px]:py-5">
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-[1.6px] text-brand-deep">Welcome to NED SPEND</span>
              <h1 className="my-2 font-display text-[40px] font-extrabold leading-[1.08] tracking-[-1px] text-ink max-[900px]:text-[32px] max-[640px]:text-[30px]">Discover more.<br /><em className="not-italic text-brand-deep">Spend less.</em></h1>
              <p className="m-0 max-w-[420px] text-[13px] leading-relaxed text-muted">Everyday finds and bundle deals from trusted suppliers, shipped direct to your door.{priceRange ? ` ${hasUnconfirmedStock ? "Catalog prices" : "In stock now"} from $${priceRange.min.toFixed(2)} to $${priceRange.max.toFixed(2)}.` : ""}</p>
              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <Button onClick={() => scrollTo("products")}>Shop Now <ArrowRight size={16} /></Button>
                <Button variant="outline" onClick={() => scrollTo("deals")}><Zap size={15} className="text-[#e62e04]" fill="#e62e04" /> Today&apos;s Deals</Button>
              </div>
              <div className="mt-5 flex items-center gap-5 text-ink">
                <div className="flex flex-col"><span className="font-display text-[20px] font-extrabold leading-none">{visibleProducts.length}</span><span className="mt-0.5 text-[10.5px] text-muted">{hasUnconfirmedStock ? "Products in catalog" : "Products in stock"}</span></div>
                <div className="h-8 w-px bg-ink/10" aria-hidden="true" />
                <div className="flex flex-col"><span className="font-display text-[20px] font-extrabold leading-none">{departments.filter((d) => d.count > 0).length}</span><span className="mt-0.5 text-[10.5px] text-muted">Departments</span></div>
                <div className="h-8 w-px bg-ink/10" aria-hidden="true" />
                <div className="flex flex-col"><span className="font-display text-[20px] font-extrabold leading-none">{deals.length}</span><span className="mt-0.5 text-[10.5px] text-muted">Deals live now</span></div>
              </div>
            </div>
            <div className="grid grid-cols-3 items-end gap-2.5 max-[640px]:mt-1" aria-label="Featured products">
              {(deals.length >= 3 ? deals : visibleProducts).slice(0, 3).map((p, i) => (
                <Link key={p.id} href={`/product/${p.id}`} className={`group overflow-hidden rounded-[10px] border border-brand-line bg-white no-underline shadow-[0_8px_20px_rgba(20,36,58,0.10)] transition-transform hover:-translate-y-1 ${i === 1 ? "mb-5" : ""}`}>
                  <span className="relative block aspect-[4/3] overflow-hidden">
                    <ProductArt category={p.category} className="h-full w-full transition-transform duration-500 group-hover:scale-105" />
                    {discountPercent(p) >= 1 && <span className="absolute left-0 top-1.5 rounded-r-full bg-[#e62e04] py-0.5 pl-1.5 pr-2 text-[10px] font-extrabold text-white">-{discountPercent(p)}%</span>}
                  </span>
                  <span className="block px-2 py-1.5">
                    <span className="block truncate text-[11px] font-medium text-ink">{p.name}</span>
                    <span className="text-[15px] font-extrabold tabular-nums text-[#e62e04]">${p.price.toFixed(2)}</span>
                    {discountPercent(p) >= 1 && <del className="ml-1 text-[10px] tabular-nums text-[#9ba5b2]">${p.oldPrice.toFixed(2)}</del>}
                  </span>
                </Link>
              ))}
            </div>
          </div>
          {/* Trust strip — honest versions only. */}
          <div className="grid grid-cols-4 divide-x divide-brand-line border-t border-brand-line bg-white max-[640px]:grid-cols-2 max-[640px]:divide-x-0">
            {[
              { icon: <Truck size={20} />, title: "Tracked delivery", sub: "Supplier ships direct, tracking in your account" },
              { icon: <ShieldCheck size={20} />, title: "Secure shopping", sub: "Checkout opens once payments are connected" },
              { icon: <Package size={20} />, title: "No payment, no order", sub: "Suppliers are contacted only after payment verifies" },
              { icon: <RotateCcw size={20} />, title: "Returns", sub: "Policy published before launch" },
            ].map((f) => (
              <div key={f.title} className="flex items-center gap-2.5 px-4 py-3 max-[640px]:border-t max-[640px]:border-brand-line">
                <span className="shrink-0 text-brand-deep">{f.icon}</span>
                <span className="min-w-0"><b className="block text-[12px] text-ink">{f.title}</b><small className="block truncate text-[10.5px] text-muted max-[900px]:whitespace-normal">{f.sub}</small></span>
              </div>
            ))}
          </div>
        </section>

        {/* Commitments strip — what NED SPEND will not fake. */}
        <div className="mt-3 flex items-center gap-2 rounded-[8px] bg-[#0a7d42] px-3.5 py-2 text-[12px] font-bold text-white">
          <BadgeCheck size={16} className="shrink-0" />
          <span className="truncate">NED SPEND Commitments</span>
          <span className="ml-auto hidden text-[11px] font-medium text-white/90 sm:block">Genuine discounts · No fake reviews · Tracked orders</span>
        </div>

        {/* Quick discovery chips — real catalog filters only. */}
        <nav className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-0.5" aria-label="Quick discovery">
          {[
            { label: "Today's Deals", action: () => scrollTo("deals") },
            { label: "Under $35", action: () => { setPriceBand("under35"); scrollTo("products"); } },
            { label: "$35–$50 deals", action: () => { setPriceBand("35to50"); scrollTo("products"); } },
            { label: "Home & Kitchen", action: () => goToCategory("Home & Kitchen") },
            { label: "Pet Supplies", action: () => goToCategory("Pet Supplies") },
            { label: "Car Accessories", action: () => goToCategory("Car Accessories") },
            { label: "New Arrivals", action: () => scrollTo("new-arrivals") },
          ].map((chip) => (
            <button key={chip.label} onClick={chip.action} className="shrink-0 rounded-full border border-brand-line bg-white px-3.5 py-1.5 text-[12px] font-bold text-brand-deep transition-all hover:border-brand hover:bg-brand-pale active:scale-[0.97]">{chip.label}</button>
          ))}
        </nav>

        <section className="mt-3 rounded-[10px] border border-brand-line bg-white p-4 max-[640px]:p-3" id="deals">
          <SectionHeader accent={<Zap size={19} className="text-[#e62e04]" fill="#e62e04" />} title="Lightning Deals" sub={biggestSaving > 0 ? `Genuine discounts only — save up to $${biggestSaving.toFixed(2)} vs compare-at price. No countdowns, no fake scarcity.` : "Genuine discounts only — compare-at price above the selling price."} viewAllLabel="View all" onViewAll={() => scrollTo("products")} count={`${deals.length} deals`} />
          {deals.length > 0 ? <div className="scroll-row mt-3 grid grid-cols-4 gap-3 max-[900px]:grid-cols-3">{deals.map(productCard)}</div> : <div className="mt-6 rounded-[14px] border border-dashed border-[#c3d6f7] bg-brand-pale px-6 py-11 text-center"><p className="m-0 font-display text-[17px] font-extrabold text-[#142a4c]">No deals right now</p><p className="mx-auto mt-1.5 max-w-[420px] text-xs leading-relaxed text-muted">Deals appear here when a product has a compare-at price above its selling price — no invented discounts.</p></div>}
        </section>

        <section className="mt-3 rounded-[10px] border border-brand-line bg-white p-4 max-[640px]:p-3" id="departments">
          <SectionHeader title="Shop by Category" sub="Browse by department — counts are live from the catalog." />
          <div className="mt-3 grid grid-cols-4 gap-3 max-[640px]:grid-cols-4 max-[640px]:gap-2">
            {departments.map((d) => (
              <Link key={d.display} className="group overflow-hidden rounded-[14px] border border-brand-line bg-white no-underline transition-all hover:-translate-y-0.5 hover:border-[#b9d2f2] hover:shadow-[0_14px_30px_rgba(20,36,58,0.14)]" href={`/category/${d.slug}`}>
                <CategoryArt slug={d.slug} className="h-36 w-full max-[900px]:h-24 max-[640px]:h-16" />
                <span className="block px-3 py-2.5 text-left max-[640px]:px-2">
                  <b className="block truncate font-display text-[15px] font-extrabold text-ink max-[640px]:text-[11px]">{d.display}</b>
                  <small className="block truncate text-[11.5px] text-muted max-[640px]:hidden">{d.subtitle}</small>
                  <small className="text-[10.5px] font-bold text-brand-deep">{d.count === 0 ? "Coming soon" : `${d.count} product${d.count === 1 ? "" : "s"}`}</small>
                </span>
              </Link>
            ))}
          </div>
        </section>

        <section className="mt-3 rounded-[10px] border border-brand-line bg-white p-4 max-[640px]:p-3" id="new-arrivals">
          <SectionHeader title="New Arrivals" sub="Recently imported supplier products." viewAllLabel="View all" onViewAll={() => scrollTo("products")} count={`${newArrivals.length} products`} />
          <p className="mb-2 mt-1 text-[11px] text-muted">No arrival dates yet — listed in reverse catalog order until import dates exist.</p>
          <div className="scroll-row grid grid-cols-4 gap-3 max-[900px]:grid-cols-3">{newArrivals.map(productCard)}</div>
        </section>

        <section className="mt-3 rounded-[10px] border border-brand-line bg-white p-4 max-[640px]:p-3" id="best-sellers">
          <SectionHeader title="Best Sellers" sub="No sales data yet — sorted by availability until real orders exist." viewAllLabel="View all" onViewAll={() => scrollTo("products")} count={`${bestSellers.length} products`} />
          
          <div className="scroll-row grid grid-cols-4 gap-3 max-[900px]:grid-cols-3">{bestSellers.map(productCard)}</div>
        </section>

        <section className="mt-3 rounded-[10px] border border-brand-line bg-white p-4 max-[640px]:p-3" id="collections">
          <SectionHeader title="Featured Collections" sub="Curated product groups from the catalog." />
          <div className="mt-3 grid grid-cols-3 gap-3 max-[640px]:grid-cols-1">
            {collections.map((c) => (
              <button key={c.name} className="group overflow-hidden rounded-[10px] border border-brand-line bg-white p-0 text-left transition-all hover:-translate-y-0.5 hover:border-[#b9d2f2] hover:shadow-[0_10px_24px_rgba(20,36,58,0.10)]" onClick={() => goToCategory(c.category)}>
                <CategoryArt slug={c.slug} className="h-36 w-full max-[640px]:h-28" />
                <span className="block px-3.5 py-3">
                  <b className="flex items-center justify-between font-display text-[15px] font-extrabold text-ink">{c.name} <ArrowRight size={15} className="text-brand-deep transition-transform group-hover:translate-x-0.5" /></b>
                  <span className="mt-0.5 block text-[12px] leading-relaxed text-muted">{c.blurb}</span>
                  <small className="mt-1.5 block text-[11px] font-bold text-brand-deep">{c.items.length === 0 ? "No products yet" : `Shop ${c.items.length} product${c.items.length === 1 ? "" : "s"}`}</small>
                </span>
              </button>
            ))}
          </div>
          {/* How it works — compact, honest supplier-direct steps. */}
          <div className="mt-4 grid grid-cols-4 gap-3 border-t border-brand-line pt-3.5 max-[900px]:grid-cols-2">
            {[
              { icon: <ShoppingCart size={17} />, title: "1. You order", sub: "Cart is a shopping list until payments connect." },
              { icon: <ShieldCheck size={17} />, title: "2. Payment verified", sub: "No supplier contacted before payment confirms." },
              { icon: <Truck size={17} />, title: "3. Supplier ships direct", sub: "Best eligible supplier packs and ships to you." },
              { icon: <Package size={17} />, title: "4. Tracking to you", sub: "Delivery updates in your account." },
            ].map((s) => (
              <div key={s.title} className="flex gap-2.5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-soft text-brand-deep">{s.icon}</span>
                <span><b className="block text-[12px] text-ink">{s.title}</b><small className="block text-[11px] leading-snug text-muted">{s.sub}</small></span>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-3 rounded-[10px] border border-brand-line bg-white p-4 max-[640px]:p-3" id="products">
          <SectionHeader title="Explore Your Interests" sub="Popular picks across our favorite categories." count={`${filtered.length} products`} />
          {!liveCatalog && <p className="mt-2 rounded-md border border-[#f5d98a] bg-[#fff8e6] px-3 py-2 text-[11px] leading-relaxed text-[#7a5b12]">Seed catalog — these {products.length} bundles are sample listings from Dec 2026 research. Supplier costs are not live prices, and checkout is not connected yet.</p>}
          {liveCatalog && <p className="mt-2 rounded-md border border-[#f5d98a] bg-[#fff8e6] px-3 py-2 text-[11px] leading-relaxed text-[#7a5b12]">Live catalog — products loaded from Supabase.{hasUnconfirmedStock ? " Supplier stock sync is stale, so availability is being confirmed — products stay listed, checkout stays off until stock and payments are verified." : ""}</p>}
          <div className="no-scrollbar flex gap-2 overflow-x-auto py-3">{[{ display: "All", supabase: "All", emoji: "✦" }, ...DISPLAY_CATEGORIES].map((c) => <button key={c.display} onClick={() => setCategory(c.supabase)} className={`flex items-center gap-2 whitespace-nowrap rounded-full border px-[15px] py-2 text-xs transition-all active:scale-[0.97] ${category === c.supabase ? "border-brand bg-brand font-bold text-white shadow-primary" : "border-[#e1e9f4] bg-white text-[#4a5a70] hover:border-[#8ab3f5] hover:text-brand"}`}>{"slug" in c ? <CategoryChip slug={c.slug} size={24} /> : <LayoutGrid size={15} />}{c.display}</button>)}</div>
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
          <div className="grid grid-cols-4 gap-3 max-[900px]:grid-cols-3 max-[640px]:grid-cols-2 max-[640px]:gap-2">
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

    <section className="mx-auto mb-4 flex max-w-store items-center justify-between gap-4 rounded-[10px] border border-brand-line bg-white px-6 py-5 max-[900px]:mx-4 max-[640px]:mx-2 max-[640px]:block max-[640px]:px-4"><div><span className="text-[10px] font-extrabold uppercase tracking-[1.4px] text-brand-deep">Deals in your inbox</span><h2 className="my-1 font-display text-[20px] font-extrabold text-ink">Deals, discoveries &amp; more.</h2><p className="m-0 text-[12px] text-muted">Stay in the loop as NED SPEND grows.</p></div><form className="flex w-[42%] gap-2 max-[640px]:mt-3 max-[640px]:w-full" onSubmit={(e) => { e.preventDefault(); showNotice("Thanks! Email sign-up will be connected soon."); }}><Input type="email" required placeholder="Enter your email address" className="h-[42px] flex-1" /><Button>Join us</Button></form></section>
    <footer className="bg-gradient-to-b from-navy to-[#0a1f3f] px-[max(32px,calc((100%-1280px)/2))] py-10 text-white max-[640px]:px-4 max-[640px]:py-8">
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
      {count === 0 ? <div className="empty-cart"><span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-brand-soft text-brand-deep"><ShoppingBag size={30} /></span><h3>Your cart is waiting</h3><p>Add something you love and it will show up here.</p><Button onClick={() => setCartOpen(false)}>Continue shopping</Button></div> : <>
        <div className="cart-items">{products.filter((p) => cart[p.id] > 0).map((p) => <div className="cart-item" key={p.id}><div className="h-[52px] w-[64px] shrink-0 overflow-hidden rounded-[8px] border border-brand-line"><ProductArt category={p.category} className="h-full w-full" /></div><div className="cart-desc"><b>{p.name}</b><strong>${p.price.toFixed(2)}</strong><div className="quantity"><button aria-label={`Decrease quantity of ${p.name}`} onClick={() => change(p.id, -1)}><Minus size={13} /></button><span className="tabular-nums">{cart[p.id]}</span><button aria-label={`Increase quantity of ${p.name}`} onClick={() => change(p.id, 1)}><Plus size={13} /></button></div></div><button className="remove" onClick={() => setCart((c) => ({ ...c, [p.id]: 0 }))}>Remove</button></div>)}</div>
        <div className="cart-summary"><div><span>Subtotal</span><b>${subtotal.toFixed(2)}</b></div><small>Shipping, taxes and payment options will be calculated at checkout.</small><Link className="primary full" href="/checkout">Continue to checkout</Link></div></>}
    </aside></div>}
  </main>;
}
