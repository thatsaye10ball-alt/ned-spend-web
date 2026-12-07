"use client";

// NED SPEND — homepage, locked storefront design (2026-12-07).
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
// Logo: the teddy bear is IN the logo only — public/ned-spend-logo.png
// (teddy bear + wordmark), top left in the header. No teddy-bear
// decoration anywhere else on the page.
//
// All shopping sections are populated from the product catalog
// (lib/seed-products.ts, or Supabase when configured) — never from
// hard-coded product lists:
//   Deals = products with a compare-at price above the selling price
//     (discount of at least 1%).
//   Out-of-stock products (availableStock === 0) are excluded from the
//     shopping sections and show as unavailable on their detail page.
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
import { Search, ShoppingCart, UserRound, Menu, MapPin, ChevronDown, Heart, Truck, ShieldCheck, Headphones, X, Plus, Minus, ArrowRight, Sparkles, Package, Bookmark } from "lucide-react";
import { SEED_PRODUCTS } from "../lib/seed-catalog";
import { getInventoryStatus, matchesQuery } from "../lib/catalog";
import { fetchActiveProducts, isSupabaseConfigured } from "../lib/supabase";
import { readCart } from "../lib/cart";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { Input } from "../components/ui/input";

// Seed catalog: the 6 researched bundles (see lib/seed-catalog.ts). No fake
// ratings or review counts — bundles have none until real customers review
// them. When Supabase is configured and holds active products, those
// replace the seed list; until then the seed list is what shoppers see.
type Product = { id: string; name: string; category: string; price: number; oldPrice: number; tag?: string; emoji: string; tone: string; blurb?: string; availableStock?: number; deliveryDaysMin?: number; deliveryDaysMax?: number };
const seedProducts: Product[] = SEED_PRODUCTS.map((p) => ({ id: p.slug, name: p.name, category: p.category, price: p.price, oldPrice: p.compareAtPrice, tag: p.tag, emoji: p.emoji, tone: p.tone, blurb: p.blurb, availableStock: p.availableStock, deliveryDaysMin: p.deliveryDaysMin, deliveryDaysMax: p.deliveryDaysMax }));

// Locked design categories → Supabase category names (migration 0001).
// "More" expands to the remaining Supabase category, Pet Supplies.
const DISPLAY_CATEGORIES = [
  { display: "Electronics", supabase: "Electronics & Accessories", slug: "electronics-accessories", emoji: "🎧" },
  { display: "Home", supabase: "Home & Kitchen", slug: "home-kitchen", emoji: "🏠" },
  { display: "Fashion", supabase: "Fashion & Accessories", slug: "fashion-accessories", emoji: "👟" },
  { display: "Beauty", supabase: "Beauty & Personal Care", slug: "beauty-personal-care", emoji: "✨" },
  { display: "Sports", supabase: "Sports & Fitness", slug: "sports-fitness", emoji: "🏃" },
  { display: "Toys", supabase: "Toys & Games", slug: "toys-games", emoji: "🧩" },
  { display: "Automotive", supabase: "Car Accessories", slug: "car-accessories", emoji: "🚗" },
  { display: "Pet Supplies", supabase: "Pet Supplies", slug: "pet-supplies", emoji: "🐾" },
] as const;
const SIDEBAR_CATEGORIES = [
  { display: "All Categories", supabase: "All", emoji: "✦" },
  ...DISPLAY_CATEGORIES.slice(0, 7),
  { display: "More", supabase: "Pet Supplies", emoji: "➕" },
];
const toneForCategory: Record<string, string> = { "Car Accessories": "blue", "Pet Supplies": "sand", "Home & Kitchen": "lavender", "Electronics & Accessories": "blue", "Fashion & Accessories": "peach", "Beauty & Personal Care": "pink", "Sports & Fitness": "mint", "Toys & Games": "lavender" };
const emojiForCategory: Record<string, string> = { "Car Accessories": "🚗", "Pet Supplies": "🐾", "Home & Kitchen": "🏠", "Electronics & Accessories": "🎧", "Fashion & Accessories": "👟", "Beauty & Personal Care": "✨", "Sports & Fitness": "🏃", "Toys & Games": "🧩" };

function discountPercent(p: Product): number {
  if (p.oldPrice <= p.price) return 0;
  return Math.round(((p.oldPrice - p.price) / p.oldPrice) * 100);
}
function isInStock(p: Product): boolean {
  return p.availableStock === undefined || p.availableStock > 0;
}

const stockBadgeVariant = {
  available: "success",
  low_stock: "warning",
  checking: "checking",
  out_of_stock: "destructive",
} as const;

export default function Home() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [products, setProducts] = useState<Product[]>(seedProducts);
  const [liveCatalog, setLiveCatalog] = useState(false);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [cartLoaded, setCartLoaded] = useState(false);
  useEffect(() => { setCart(readCart()); setCartLoaded(true); }, []);
  useEffect(() => { if (!cartLoaded) return; try { localStorage.setItem("ned-spend-cart", JSON.stringify(cart)); } catch {} }, [cart, cartLoaded]);
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    fetchActiveProducts().then((rows) => {
      if (!rows) return;
      setProducts(rows.map((r) => ({ id: r.slug, name: r.name, category: r.categories?.name ?? "Home & Kitchen", price: r.price_cents / 100, oldPrice: (r.compare_at_price_cents ?? r.price_cents) / 100, emoji: emojiForCategory[r.categories?.name ?? ""] ?? "🛍️", tone: (toneForCategory[r.categories?.name ?? ""] ?? "blue") as Product["tone"] })));
      setLiveCatalog(true);
    });
  }, []);
  const [cartOpen, setCartOpen] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [savedCount, setSavedCount] = useState(0);
  const [notice, setNotice] = useState("");
  // Search matches name, description, contents and category. The
  // seed catalog carries the full text; live products (no contents
  // in the client yet) match on name, blurb and category.
  const filtered = useMemo(() => {
    const byCategory = category === "All" ? products : products.filter((p) => p.category === category);
    if (query.trim() === "") return byCategory;
    const seedById = new Map(SEED_PRODUCTS.map((s) => [s.slug, s]));
    return byCategory.filter((p) => {
      const seed = seedById.get(p.id);
      const haystack = seed
        ? [seed.name, seed.blurb, seed.category, ...seed.contents].join(" ")
        : [p.name, p.blurb ?? "", p.category].join(" ");
      return matchesQuery(haystack, query);
    });
  }, [category, query, products]);
  const inStockProducts = useMemo(() => products.filter(isInStock), [products]);
  const deals = useMemo(() => inStockProducts.filter((p) => discountPercent(p) >= 1).sort((a, b) => discountPercent(b) - discountPercent(a)), [inStockProducts]);
  // No sales data yet — labelled on the page, sorted by stock (highest first).
  const bestSellers = useMemo(() => [...inStockProducts].sort((a, b) => (b.availableStock ?? 0) - (a.availableStock ?? 0)), [inStockProducts]);
  // No arrival dates yet — labelled on the page, reverse catalog order.
  const newArrivals = useMemo(() => [...inStockProducts].reverse(), [inStockProducts]);
  const departments = useMemo(() => DISPLAY_CATEGORIES.map((c) => ({ ...c, count: products.filter((p) => p.category === c.supabase && isInStock(p)).length })), [products]);
  const collections = useMemo(() => [
    { name: "Car & Travel", blurb: "Keep the car tidy on every trip.", category: "Car Accessories", emoji: "🚗" },
    { name: "Pet Care", blurb: "Clean trips and a fur-free home.", category: "Pet Supplies", emoji: "🐾" },
    { name: "Home Storage", blurb: "Seasonal storage and closet resets.", category: "Home & Kitchen", emoji: "🏠" },
  ].map((c) => ({ ...c, items: inStockProducts.filter((p) => p.category === c.category) })), [inStockProducts]);
  const count = Object.values(cart).reduce((a, b) => a + b, 0);
  const subtotal = products.reduce((sum, p) => sum + p.price * (cart[p.id] || 0), 0);
  const add = (id: string) => setCart((c) => ({ ...c, [id]: (c[id] || 0) + 1 }));
  const change = (id: string, n: number) => setCart((c) => ({ ...c, [id]: Math.max(0, (c[id] || 0) + n) }));
  const showNotice = (s: string) => { setNotice(s); setTimeout(() => setNotice(""), 2600); };
  const goToCategory = (supabaseName: string) => { setCategory(supabaseName); setMobileMenu(false); document.getElementById("products")?.scrollIntoView({ behavior: "smooth" }); };
  const scrollTo = (id: string) => { setMobileMenu(false); document.getElementById(id)?.scrollIntoView({ behavior: "smooth" }); };
  const saveProduct = (id: string) => { setSavedCount((n) => n + 1); showNotice(`Saved to your list (item ${id}). Saved items list is coming soon.`); };

  const productCard = (p: Product) => {
    const status = p.availableStock === undefined ? null : getInventoryStatus({ slug: p.id, availableStock: p.availableStock });
    const outOfStock = status?.status === "out_of_stock";
    return (
    <article key={p.id} className="group overflow-hidden rounded-[10px] border border-brand-line bg-white transition-all duration-200 hover:-translate-y-[3px] hover:shadow-card">
      <div className={`product-art ${p.tone}`}>
        <button className="heart" aria-label="Save product" onClick={() => saveProduct(p.id)}><Heart size={18} /></button>
        {p.tag && <Badge variant="outline" className="absolute left-3 top-3 bg-white/90 text-[9px] uppercase tracking-wide">{p.tag}</Badge>}
        {discountPercent(p) >= 1 && <Badge className="absolute right-3 top-3">-{discountPercent(p)}%</Badge>}
        <span className="product-emoji">{p.emoji}</span>
      </div>
      <div className="p-3.5">
        <small className="text-[10px] text-[#8490a1]">{p.category}</small>
        <h3 className="my-1.5 min-h-9 text-[13px] leading-snug text-[#25344c]"><Link className="product-link" href={`/product/${p.id}`}>{p.name}</Link></h3>
        {p.blurb && <p className="mb-1 text-[11px] leading-relaxed text-muted">{p.blurb}</p>}
        <div className="my-2.5 flex items-center gap-2"><strong className="text-[17px] text-[#172b4a]">${p.price.toFixed(2)}</strong><del className="text-[11px] text-[#9ba5b2]">${p.oldPrice.toFixed(2)}</del></div>
        {status && <Badge variant={stockBadgeVariant[status.status]} title={status.detail} className="mb-2">{status.label}</Badge>}
        {status?.status === "checking" && <p className="mb-1 text-[11px] leading-relaxed text-muted">{status.detail}</p>}
        {p.deliveryDaysMin !== undefined && <p className="mb-2 text-[11px] text-muted">Delivery {p.deliveryDaysMin}–{p.deliveryDaysMax} days</p>}
        {outOfStock ? (
          <Button variant="outline" className="w-full" disabled>Out of stock</Button>
        ) : (
          <Button variant="outline" className="w-full" onClick={() => { add(p.id); showNotice("Added to your cart."); }}><Plus size={16} /> Add to cart</Button>
        )}
        <Link className="mt-2 block text-center text-[11px] font-bold text-brand hover:underline" href={`/product/${p.id}`}>View details →</Link>
      </div>
    </article>
    );
  };

  return <main>
    <div className="bg-brand-pale py-2 text-center text-xs text-[#31527f]">Welcome to NED SPEND <span className="px-2 text-[#9cb5dc]">•</span> Shop More. Spend Less.</div>
    <header className="flex h-[86px] items-center gap-6 border-b border-brand-line bg-white px-[max(32px,calc((100%-1240px)/2))] max-[900px]:gap-3.5 max-[900px]:px-5 max-[640px]:h-auto max-[640px]:min-h-[72px] max-[640px]:flex-wrap max-[640px]:gap-2.5 max-[640px]:px-3.5 max-[640px]:py-2.5">
      <button className="hidden items-center border-0 bg-transparent p-1.5 text-[#263d5c] max-[640px]:flex" aria-label="Open menu" onClick={() => setMobileMenu(!mobileMenu)}><Menu /></button>
      {/* Logo top left: teddy bear + wordmark, the only teddy bear on the page. */}
      <Link className="mr-auto flex items-center gap-2 whitespace-nowrap font-display text-[22px] font-extrabold tracking-tight text-[#0b4cb8] no-underline max-[640px]:text-[19px]" href="/">
        <Image src="/ned-spend-logo.png" alt="NED SPEND teddy bear logo" width={54} height={54} priority className="h-[54px] w-[54px] rounded-[13px] object-cover max-[640px]:h-[42px] max-[640px]:w-[42px]" />
        <span>NED<span className="text-brand">SPEND</span></span>
      </Link>
      <div className="hidden items-center gap-1.5 whitespace-nowrap text-[#31527f] lg:flex"><MapPin size={17} /><div><small className="block text-[10px] text-[#78869a]">Deliver to</small><strong className="text-xs text-[#1d2c43]">United States</strong></div><ChevronDown size={14} /></div>
      <form className="flex h-11 flex-1 overflow-hidden rounded-md border-2 border-brand max-[640px]:order-5 max-[640px]:h-[41px] max-[640px]:basis-full" onSubmit={(e) => { e.preventDefault(); scrollTo("products"); }}>
        <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find products…" aria-label="Search products" className="h-full flex-1 rounded-none border-0 px-3.5 focus-visible:ring-0" />
        <button aria-label="Search" className="grid w-[54px] place-items-center border-0 bg-brand text-white transition-colors hover:bg-brand-deep"><Search size={20} /></button>
      </form>
      <Link className="hidden items-center gap-2 text-left text-[#263d5c] no-underline lg:flex" href="/account/orders"><Package size={20} /><span><small className="block text-[10px] text-[#78869a]">Returns</small><strong className="text-xs text-[#1d2c43]">Orders</strong></span></Link>
      <button className="hidden items-center gap-2 border-0 bg-transparent text-left text-[#263d5c] lg:flex" onClick={() => showNotice("Saved items are coming soon.")}><Bookmark size={20} /><span><small className="block text-[10px] text-[#78869a]">Saved</small><strong className="text-xs text-[#1d2c43]">{savedCount > 0 ? `${savedCount} saved` : "Saved items"}</strong></span></button>
      <Link className="hidden items-center gap-2 text-left text-[#263d5c] no-underline md:flex" href="/auth/sign-in"><UserRound size={20} /><span><small className="block text-[10px] text-[#78869a]">Hello, sign in</small><strong className="text-xs text-[#1d2c43]">Account</strong></span></Link>
      <button className="relative flex items-center gap-2 border-0 bg-transparent font-bold text-[#263d5c]" onClick={() => setCartOpen(true)}><ShoppingCart size={25} /><b className="absolute -top-2 left-[15px] grid h-[19px] min-w-[19px] place-items-center rounded-full bg-[#ffb52e] text-[11px] text-[#132b50]">{count}</b><span className="max-[640px]:hidden">Cart</span></button>
    </header>
    <nav className={`flex h-12 items-center gap-7 border-b border-brand-line px-[max(32px,calc((100%-1240px)/2))] text-[13px] max-[900px]:gap-4 max-[900px]:overflow-auto max-[900px]:px-5 ${mobileMenu ? "max-[640px]:flex max-[640px]:h-auto max-[640px]:flex-wrap max-[640px]:gap-x-[18px] max-[640px]:gap-y-2 max-[640px]:px-4 max-[640px]:py-2.5" : "max-[640px]:hidden"}`} aria-label="Main navigation">
      <button className="flex items-center gap-2 border-0 bg-transparent font-bold text-[#183c72]" onClick={() => scrollTo("products")}><Menu size={18} /> All Categories</button>
      <button className="border-0 bg-transparent p-2 text-[#33445d] hover:text-brand" onClick={() => scrollTo("deals")}>Hot Offers</button>
      <button className="border-0 bg-transparent p-2 text-[#33445d] hover:text-brand" onClick={() => scrollTo("new-arrivals")}>New Arrivals</button>
      <button className="border-0 bg-transparent p-2 text-[#33445d] hover:text-brand" onClick={() => scrollTo("best-sellers")}>Best Sellers</button>
      <button className="border-0 bg-transparent p-2 text-[#33445d] hover:text-brand" onClick={() => showNotice("Help center is coming soon.")}>Help</button>
    </nav>

    <div className="mx-auto grid max-w-store grid-cols-[230px_minmax(0,1fr)] gap-7 px-8 max-[900px]:grid-cols-1 max-[900px]:gap-0 max-[900px]:px-5 max-[640px]:px-3">
      <aside className="sticky top-4 h-fit self-start rounded-xl border border-brand-line bg-white p-[18px_14px] max-[900px]:hidden" aria-label="Product categories">
        <h2 className="mb-3 font-display text-[15px] font-extrabold tracking-normal text-[#142a4c]">Shop by category</h2>
        <ul className="m-0 list-none p-0">
          {SIDEBAR_CATEGORIES.map((c) => (
            <li key={c.display}>
              <button className={`flex w-full items-center gap-2 rounded-md border-0 px-2 py-2 text-left text-[13px] ${category === c.supabase ? "bg-brand-soft font-bold text-brand" : "bg-transparent text-[#33445d] hover:bg-brand-pale"}`} onClick={() => goToCategory(c.supabase)}>
                <span>{c.emoji}</span> {c.display}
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
        <section className="relative mt-7 grid min-h-[385px] grid-cols-2 overflow-hidden rounded-[17px] bg-gradient-to-br from-[#f0f6ff] via-[#f7faff] to-[#e8f1ff] px-[66px] py-[45px] max-[900px]:px-[35px] max-[900px]:py-[35px] max-[900px]:grid-cols-[1fr_0.8fr] max-[640px]:mx-0 max-[640px]:mt-4 max-[640px]:block max-[640px]:min-h-[510px] max-[640px]:px-[22px] max-[640px]:py-[27px]">
          <div className="relative z-[1]">
            <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[1.4px] text-[#4771b3]"><Sparkles size={15} /> NED SPEND COLLECTION</div>
            <h1 className="my-[18px] font-display text-[52px] font-extrabold leading-[1.08] tracking-[-2px] text-[#142a4c] max-[900px]:text-[43px] max-[640px]:text-[42px]">Discover More.<br /><em className="not-italic text-brand">Spend Less.</em></h1>
            <p className="max-w-[440px] text-sm leading-relaxed text-[#5f6f85] max-[640px]:text-[13px]">Shop the collection — everyday essentials from trusted suppliers, with prices that make every dollar go further.</p>
            <Button className="mt-3" onClick={() => scrollTo("products")}>Shop the collection <ArrowRight size={18} /></Button>
            <div className="mt-[26px] flex gap-[23px] text-[11px] text-[#456184]"><span className="flex items-center gap-1.5"><ShieldCheck size={16} /> Secure shopping</span><span className="flex items-center gap-1.5"><Truck size={16} /> Order tracking</span></div>
          </div>
          <div className="hero-art">
            <div className="circle circle-one"></div><div className="circle circle-two"></div>
            <div className="deal-card"><span>FIND YOUR<br />NEXT FAVORITE</span><strong>Everyday<br />discoveries</strong><small>SHOP NED SPEND</small></div>
            <div className="float-item float-headphones">🎧</div><div className="float-item float-bag">🛍️</div><div className="float-item float-lamp">💡</div>
          </div>
        </section>

        <section className="mx-auto mb-[58px] mt-[22px] grid grid-cols-3 rounded-[10px] border border-brand-line px-[30px] py-[19px] max-[640px]:mx-3 max-[640px]:mb-[42px] max-[640px]:mt-[14px] max-[640px]:grid-cols-1 max-[640px]:px-[17px] max-[640px]:py-2">
          <div className="flex items-center justify-center gap-3 border-r border-brand-line text-brand max-[640px]:justify-start max-[640px]:border-b max-[640px]:border-r-0 max-[640px]:py-3"><Truck /><span><b className="block text-xs text-[#263d5c]">Delivery updates</b><small className="mt-1 block text-[10px] text-[#8490a1]">Follow your order journey</small></span></div>
          <div className="flex items-center justify-center gap-3 border-r border-brand-line text-brand max-[640px]:justify-start max-[640px]:border-b max-[640px]:border-r-0 max-[640px]:py-3"><ShieldCheck /><span><b className="block text-xs text-[#263d5c]">Shopping with confidence</b><small className="mt-1 block text-[10px] text-[#8490a1]">Support when you need it</small></span></div>
          <div className="flex items-center justify-center gap-3 text-brand max-[640px]:justify-start max-[640px]:py-3"><Headphones /><span><b className="block text-xs text-[#263d5c]">Here to help</b><small className="mt-1 block text-[10px] text-[#8490a1]">Customer support is coming</small></span></div>
        </section>

        <section className="mb-12" id="deals">
          <div className="flex items-end justify-between"><div><span className="text-[10px] font-extrabold uppercase tracking-[1.4px] text-brand">DEALS &amp; OFFERS</span><h2 className="my-2 font-display text-[28px] font-extrabold tracking-[-0.8px] text-ink max-[640px]:text-[23px]">Deals &amp; Offers</h2><p className="m-0 text-[13px] text-muted">Discounted products — compare-at price above the selling price.</p></div><span className="pb-1 text-xs text-[#738198]">{deals.length} deals</span></div>
          {deals.length > 0 ? <div className="mt-6 grid grid-cols-4 gap-5 max-[900px]:grid-cols-3 max-[640px]:grid-cols-2 max-[640px]:gap-2.5">{deals.map(productCard)}</div> : <p className="py-11 text-center text-[#7c899c]">No deals right now. Deals appear when a product has a compare-at price above its selling price.</p>}
        </section>

        <section className="mb-12" id="departments">
          <div className="flex items-end justify-between"><div><span className="text-[10px] font-extrabold uppercase tracking-[1.4px] text-brand">POPULAR DEPARTMENTS</span><h2 className="my-2 font-display text-[28px] font-extrabold tracking-[-0.8px] text-ink max-[640px]:text-[23px]">Popular Departments</h2><p className="m-0 text-[13px] text-muted">Browse by department — counts are live from the catalog.</p></div></div>
          <div className="mt-6 grid grid-cols-4 gap-3.5 max-[900px]:grid-cols-2">
            {departments.map((d) => (
              <Link key={d.display} className="flex flex-col items-center gap-1.5 rounded-[10px] border border-brand-line bg-white p-[18px_12px] text-center no-underline transition-all hover:border-[#8ab3f5] hover:shadow-card" href={`/category/${d.slug}`}>
                <span className="text-[34px]">{d.emoji}</span><b className="text-[13px] text-[#25344c]">{d.display}</b><small className="text-[11px] text-[#8490a1]">{d.count === 0 ? "No products yet" : `${d.count} product${d.count === 1 ? "" : "s"}`}</small>
              </Link>
            ))}
          </div>
        </section>

        <section className="mb-12" id="new-arrivals">
          <div className="flex items-end justify-between"><div><span className="text-[10px] font-extrabold uppercase tracking-[1.4px] text-brand">NEW ARRIVALS</span><h2 className="my-2 font-display text-[28px] font-extrabold tracking-[-0.8px] text-ink max-[640px]:text-[23px]">New Arrivals</h2><p className="m-0 text-[13px] text-muted">Recently imported supplier products.</p></div><span className="pb-1 text-xs text-[#738198]">{newArrivals.length} products</span></div>
          <p className="mb-[18px] rounded-lg border border-[#dbe7fb] bg-brand-pale px-3 py-2 text-xs leading-relaxed text-muted">Seed ordering — no arrival dates exist yet, so this lists the catalog in reverse order. Real recency needs an import date per product.</p>
          <div className="grid grid-cols-4 gap-5 max-[900px]:grid-cols-3 max-[640px]:grid-cols-2 max-[640px]:gap-2.5">{newArrivals.map(productCard)}</div>
        </section>

        <section className="mb-12" id="best-sellers">
          <div className="flex items-end justify-between"><div><span className="text-[10px] font-extrabold uppercase tracking-[1.4px] text-brand">BEST SELLERS</span><h2 className="my-2 font-display text-[28px] font-extrabold tracking-[-0.8px] text-ink max-[640px]:text-[23px]">Best Sellers</h2><p className="m-0 text-[13px] text-muted">Highest-selling products.</p></div><span className="pb-1 text-xs text-[#738198]">{bestSellers.length} products</span></div>
          <p className="mb-[18px] rounded-lg border border-[#dbe7fb] bg-brand-pale px-3 py-2 text-xs leading-relaxed text-muted">Seed ordering — no sales data exists yet, so this is sorted by available stock, highest first, not by sales. Real best-seller ranking needs order data.</p>
          <div className="grid grid-cols-4 gap-5 max-[900px]:grid-cols-3 max-[640px]:grid-cols-2 max-[640px]:gap-2.5">{bestSellers.map(productCard)}</div>
        </section>

        <section className="mb-12" id="collections">
          <div className="flex items-end justify-between"><div><span className="text-[10px] font-extrabold uppercase tracking-[1.4px] text-brand">FEATURED COLLECTIONS</span><h2 className="my-2 font-display text-[28px] font-extrabold tracking-[-0.8px] text-ink max-[640px]:text-[23px]">Featured Collections</h2><p className="m-0 text-[13px] text-muted">Curated product groups from the catalog.</p></div></div>
          <div className="mt-6 grid grid-cols-3 gap-3.5 max-[900px]:grid-cols-1">
            {collections.map((c) => (
              <button key={c.name} className="flex flex-col gap-1.5 rounded-[10px] border border-brand-line bg-brand-pale p-5 text-left transition-colors hover:border-[#8ab3f5]" onClick={() => goToCategory(c.category)}>
                <span className="text-[32px]">{c.emoji}</span><b className="text-[15px] text-[#142a4c]">{c.name}</b><p className="m-0 text-xs leading-relaxed text-[#5f6f85]">{c.blurb}</p><small className="text-[11px] font-bold text-brand">{c.items.length === 0 ? "No products yet" : `${c.items.length} product${c.items.length === 1 ? "" : "s"}`}</small>
              </button>
            ))}
          </div>
        </section>

        <section className="mb-12" id="products">
          <div className="flex items-end justify-between"><div><span className="text-[10px] font-extrabold uppercase tracking-[1.4px] text-brand">THE NED SPEND EDIT</span><h2 className="my-2 font-display text-[28px] font-extrabold tracking-[-0.8px] text-ink max-[640px]:text-[23px]">Find something you love</h2><p className="m-0 text-[13px] text-muted">Explore popular picks across our favorite categories.</p></div><span className="pb-1 text-xs text-[#738198]">{filtered.length} products</span></div>
          {!liveCatalog && <p className="mt-3.5 rounded-lg border border-[#f5d98a] bg-[#fff8e6] px-3.5 py-2.5 text-xs leading-relaxed text-[#7a5b12]">Seed catalog — these {products.length} bundles are sample listings from Dec 2026 research. Supplier costs are not live prices, and checkout is not connected yet.</p>}
          {liveCatalog && <p className="mt-3.5 rounded-lg border border-[#f5d98a] bg-[#fff8e6] px-3.5 py-2.5 text-xs leading-relaxed text-[#7a5b12]">Live catalog — products loaded from Supabase.</p>}
          <div className="flex gap-2.5 overflow-auto py-[23px]">{[{ display: "All", supabase: "All", emoji: "✦" }, ...DISPLAY_CATEGORIES].map((c) => <button key={c.display} onClick={() => setCategory(c.supabase)} className={`flex items-center gap-2 whitespace-nowrap rounded-full border px-[15px] py-2 text-xs ${category === c.supabase ? "border-[#8ab3f5] bg-brand-soft font-bold text-brand" : "border-[#e1e9f4] bg-white text-[#4a5a70] hover:border-[#8ab3f5] hover:text-brand"}`}><span className="text-base">{c.emoji}</span>{c.display}</button>)}</div>
          <div className="grid grid-cols-4 gap-5 max-[900px]:grid-cols-3 max-[640px]:grid-cols-2 max-[640px]:gap-2.5">
            {filtered.filter(isInStock).map(productCard)}
            {filtered.filter((p) => !isInStock(p)).map((p) => (
              <article className="overflow-hidden rounded-[10px] border border-brand-line bg-white opacity-65" key={p.id}>
                <div className={`product-art ${p.tone}`}><span className="product-emoji">{p.emoji}</span></div>
                <div className="p-3.5"><small className="text-[10px] text-[#8490a1]">{p.category}</small><h3 className="my-1.5 text-[13px] leading-snug text-[#25344c]"><Link className="product-link" href={`/product/${p.id}`}>{p.name}</Link></h3><p className="text-[11px] text-muted">Currently out of stock</p></div>
              </article>
            ))}
            {filtered.length === 0 && <div className="col-span-full py-11 text-center text-[#7c899c]">No products match that search. Try another term or category.</div>}
          </div>
        </section>
      </div>
    </div>

    <section className="mx-auto mb-[55px] flex max-w-store items-center justify-between rounded-[13px] bg-[#f1f6ff] px-[42px] py-[30px] max-[900px]:mx-5 max-[640px]:mx-3 max-[640px]:block max-[640px]:px-[23px] max-[640px]:py-[23px]"><div><span className="text-[10px] font-extrabold uppercase tracking-[1.4px] text-[#4771b3]">A LITTLE MORE GOOD IN YOUR INBOX</span><h2 className="my-2 font-display text-2xl font-extrabold text-ink max-[640px]:text-[21px]">Deals, discoveries &amp; more.</h2><p className="m-0 text-xs text-muted">Stay in the loop as NED SPEND grows.</p></div><form className="flex w-[45%] gap-2 max-[640px]:mt-[18px] max-[640px]:w-full" onSubmit={(e) => { e.preventDefault(); showNotice("Thanks! Email sign-up will be connected soon."); }}><Input type="email" required placeholder="Enter your email address" className="h-[42px] flex-1" /><Button>Join us</Button></form></section>
    <footer className="border-t border-brand-line px-[max(32px,calc((100%-1240px)/2))] py-[25px] max-[640px]:px-3.5 max-[640px]:py-5">
      <div className="flex flex-wrap justify-between gap-8 max-[640px]:gap-[18px]">
        <div className="flex items-center gap-2 text-[#164da9]">
          <Image src="/ned-spend-logo.png" alt="NED SPEND" width={40} height={40} className="h-10 w-10 rounded-lg object-cover" />
          <div><b className="block text-[#164da9]">NED SPEND</b><small className="mt-[3px] block text-[#8190a4]">Shop More. Spend Less.</small></div>
        </div>
        <div className="flex min-w-[140px] flex-col gap-2"><b className="text-xs text-[#263d5c]">Shop</b>{DISPLAY_CATEGORIES.slice(0, 4).map((c) => <Link key={c.display} className="text-[11px] text-[#5d6e84] no-underline hover:text-brand" href={`/category/${c.slug}`}>{c.display}</Link>)}<Link className="text-[11px] text-[#5d6e84] no-underline hover:text-brand" href="/category/car-accessories">Automotive</Link><Link className="text-[11px] text-[#5d6e84] no-underline hover:text-brand" href="/">All Categories</Link></div>
        <div className="flex min-w-[140px] flex-col gap-2"><b className="text-xs text-[#263d5c]">Customer service</b><button className="border-0 bg-transparent p-0 text-left text-[11px] text-[#5d6e84] hover:text-brand" onClick={() => showNotice("Contact support is coming soon.")}>Contact us</button><button className="border-0 bg-transparent p-0 text-left text-[11px] text-[#5d6e84] hover:text-brand" onClick={() => showNotice("Shipping information will be published before launch.")}>Shipping</button><button className="border-0 bg-transparent p-0 text-left text-[11px] text-[#5d6e84] hover:text-brand" onClick={() => showNotice("Returns information will be published before launch.")}>Returns</button><button className="border-0 bg-transparent p-0 text-left text-[11px] text-[#5d6e84] hover:text-brand" onClick={() => showNotice("Help center is coming soon.")}>Help</button></div>
        <div className="flex min-w-[140px] flex-col gap-2"><b className="text-xs text-[#263d5c]">Policies</b><button className="border-0 bg-transparent p-0 text-left text-[11px] text-[#5d6e84] hover:text-brand" onClick={() => showNotice("Policies will be published before launch.")}>Privacy policy</button><button className="border-0 bg-transparent p-0 text-left text-[11px] text-[#5d6e84] hover:text-brand" onClick={() => showNotice("Policies will be published before launch.")}>Terms of service</button><button className="border-0 bg-transparent p-0 text-left text-[11px] text-[#5d6e84] hover:text-brand" onClick={() => showNotice("Policies will be published before launch.")}>Returns &amp; refunds</button><Link className="text-[11px] text-[#5d6e84] no-underline hover:text-brand" href="/seller">Seller center</Link><Link className="text-[11px] text-[#5d6e84] no-underline hover:text-brand" href="/supplier">Supplier dashboard</Link><Link className="text-[11px] text-[#5d6e84] no-underline hover:text-brand" href="/admin/inventory">Inventory (admin, seed data)</Link></div>
      </div>
      <p className="mt-[18px] text-[10px] text-[#8290a2]">© 2026 NED SPEND. All rights reserved.</p>
    </footer>
    {notice && <div className="fixed bottom-6 left-1/2 z-20 -translate-x-1/2 rounded-lg bg-[#17345d] px-5 py-3 text-xs text-white shadow-lg">{notice}</div>}
    {cartOpen && <div className="overlay" onClick={() => setCartOpen(false)}><aside className="cart-drawer" onClick={(e) => e.stopPropagation()}><div className="drawer-head"><div><small>YOUR SHOPPING BAG</small><h2>Cart ({count})</h2></div><button className="icon-btn" onClick={() => setCartOpen(false)}><X /></button></div>
      {count === 0 ? <div className="empty-cart"><span>🛍️</span><h3>Your cart is waiting</h3><p>Add something you love and it will show up here.</p><Button onClick={() => setCartOpen(false)}>Continue shopping</Button></div> : <>
        <div className="cart-items">{products.filter((p) => cart[p.id] > 0).map((p) => <div className="cart-item" key={p.id}><div className={`mini-art ${p.tone}`}>{p.emoji}</div><div className="cart-desc"><b>{p.name}</b><strong>${p.price.toFixed(2)}</strong><div className="quantity"><button onClick={() => change(p.id, -1)}><Minus size={13} /></button><span>{cart[p.id]}</span><button onClick={() => change(p.id, 1)}><Plus size={13} /></button></div></div><button className="remove" onClick={() => setCart((c) => ({ ...c, [p.id]: 0 }))}>Remove</button></div>)}</div>
        <div className="cart-summary"><div><span>Subtotal</span><b>${subtotal.toFixed(2)}</b></div><small>Shipping, taxes and payment options will be calculated at checkout.</small><Link className="primary full" href="/checkout">Continue to checkout</Link></div></>}
    </aside></div>}
  </main>;
}
