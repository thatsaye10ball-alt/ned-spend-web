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
    <article className="product-card" key={p.id}>
      <div className={`product-art ${p.tone}`}>
        <button className="heart" aria-label="Save product" onClick={() => saveProduct(p.id)}><Heart size={18} /></button>
        {p.tag && <span className="product-tag">{p.tag}</span>}
        {discountPercent(p) >= 1 && <span className="product-discount">-{discountPercent(p)}%</span>}
        <span className="product-emoji">{p.emoji}</span>
      </div>
      <div className="product-info">
        <small>{p.category}</small>
        <h3><Link className="product-link" href={`/product/${p.id}`}>{p.name}</Link></h3>
        {p.blurb && <p className="product-blurb">{p.blurb}</p>}
        <div className="price-row"><strong>${p.price.toFixed(2)}</strong><del>${p.oldPrice.toFixed(2)}</del></div>
        {status && <p className={`stock-badge stock-badge--${status.status}`} title={status.detail}>{status.label}</p>}
        {status?.status === "checking" && <p className="product-blurb">{status.detail}</p>}
        {p.deliveryDaysMin !== undefined && <p className="product-delivery">Delivery {p.deliveryDaysMin}–{p.deliveryDaysMax} days</p>}
        {outOfStock ? (
          <button className="add-button" disabled>Out of stock</button>
        ) : (
          <button className="add-button" onClick={() => { add(p.id); showNotice("Added to your cart."); }}><Plus size={16} /> Add to cart</button>
        )}
        <Link className="details-link" href={`/product/${p.id}`}>View details →</Link>
      </div>
    </article>
    );
  };

  return <main>
    <div className="topline">Welcome to NED SPEND <span>•</span> Shop More. Spend Less.</div>
    <header className="header">
      <button className="icon-btn mobile-only" aria-label="Open menu" onClick={() => setMobileMenu(!mobileMenu)}><Menu /></button>
      {/* Logo top left: teddy bear + wordmark, the only teddy bear on the page. */}
      <Link className="brand" href="/">
        <Image src="/ned-spend-logo.png" alt="NED SPEND teddy bear logo" width={54} height={54} priority />
        <span>NED<span className="brand-spend">SPEND</span></span>
      </Link>
      <div className="delivery"><MapPin size={17} /><div><small>Deliver to</small><strong>United States</strong></div><ChevronDown size={14} /></div>
      <form className="search" onSubmit={(e) => { e.preventDefault(); scrollTo("products"); }}><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find products…" aria-label="Search products" /><button aria-label="Search"><Search size={20} /></button></form>
      <Link className="header-link" href="/account/orders"><Package size={20} /><span><small>Returns</small><strong>Orders</strong></span></Link>
      <button className="header-link" onClick={() => showNotice("Saved items are coming soon.")}><Bookmark size={20} /><span><small>Saved</small><strong>{savedCount > 0 ? `${savedCount} saved` : "Saved items"}</strong></span></button>
      <Link className="account" href="/auth/sign-in"><UserRound size={20} /><span><small>Hello, sign in</small><strong>Account</strong></span></Link>
      <button className="cart-button" onClick={() => setCartOpen(true)}><ShoppingCart size={25} /><b>{count}</b><span>Cart</span></button>
    </header>
    <nav className={`nav ${mobileMenu ? "nav-open" : ""}`} aria-label="Main navigation">
      <button className="all-menu" onClick={() => scrollTo("products")}><Menu size={18} /> All Categories</button>
      <button onClick={() => scrollTo("deals")}>Hot Offers</button>
      <button onClick={() => scrollTo("new-arrivals")}>New Arrivals</button>
      <button onClick={() => scrollTo("best-sellers")}>Best Sellers</button>
      <button onClick={() => showNotice("Help center is coming soon.")}>Help</button>
    </nav>

    <div className="store-layout">
      <aside className="sidebar" aria-label="Product categories">
        <h2>Shop by category</h2>
        <ul>
          {SIDEBAR_CATEGORIES.map((c) => (
            <li key={c.display}>
              <button className={category === c.supabase ? "active" : ""} onClick={() => goToCategory(c.supabase)}>
                <span>{c.emoji}</span> {c.display}
                <span className="sidebar-count">{c.supabase === "All" ? products.length : products.filter((p) => p.category === c.supabase).length}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="sidebar-note">
          <ShieldCheck size={16} /> <b>Secure shopping</b>
          <p>Checkout will be enabled after payments are connected.</p>
        </div>
      </aside>

      <div className="store-main">
        <section className="hero">
          <div className="hero-copy">
            <div className="eyebrow"><Sparkles size={15} /> NED SPEND COLLECTION</div>
            <h1>Discover More.<br /><em>Spend Less.</em></h1>
            <p>Shop the collection — everyday essentials from trusted suppliers, with prices that make every dollar go further.</p>
            <button className="primary" onClick={() => scrollTo("products")}>Shop the collection <ArrowRight size={18} /></button>
            <div className="hero-perks"><span><ShieldCheck size={16} /> Secure shopping</span><span><Truck size={16} /> Order tracking</span></div>
          </div>
          <div className="hero-art">
            <div className="circle circle-one"></div><div className="circle circle-two"></div>
            <div className="deal-card"><span>FIND YOUR<br />NEXT FAVORITE</span><strong>Everyday<br />discoveries</strong><small>SHOP NED SPEND</small></div>
            <div className="float-item float-headphones">🎧</div><div className="float-item float-bag">🛍️</div><div className="float-item float-lamp">💡</div>
          </div>
        </section>

        <section className="benefits">
          <div><Truck /><span><b>Delivery updates</b><small>Follow your order journey</small></span></div>
          <div><ShieldCheck /><span><b>Shopping with confidence</b><small>Support when you need it</small></span></div>
          <div><Headphones /><span><b>Here to help</b><small>Customer support is coming</small></span></div>
        </section>

        <section className="shop-section" id="deals">
          <div className="section-heading"><div><span className="eyebrow blue">DEALS &amp; OFFERS</span><h2>Deals &amp; Offers</h2><p>Discounted products — compare-at price above the selling price.</p></div><span className="result-count">{deals.length} deals</span></div>
          {deals.length > 0 ? <div className="product-grid">{deals.map(productCard)}</div> : <p className="empty">No deals right now. Deals appear when a product has a compare-at price above its selling price.</p>}
        </section>

        <section className="shop-section" id="departments">
          <div className="section-heading"><div><span className="eyebrow blue">POPULAR DEPARTMENTS</span><h2>Popular Departments</h2><p>Browse by department — counts are live from the catalog.</p></div></div>
          <div className="dept-grid">
            {departments.map((d) => (
              <Link key={d.display} className="dept-card" href={`/category/${d.slug}`}>
                <span className="dept-emoji">{d.emoji}</span><b>{d.display}</b><small>{d.count === 0 ? "No products yet" : `${d.count} product${d.count === 1 ? "" : "s"}`}</small>
              </Link>
            ))}
          </div>
        </section>

        <section className="shop-section" id="new-arrivals">
          <div className="section-heading"><div><span className="eyebrow blue">NEW ARRIVALS</span><h2>New Arrivals</h2><p>Recently imported supplier products.</p></div><span className="result-count">{newArrivals.length} products</span></div>
          <p className="section-note">Seed ordering — no arrival dates exist yet, so this lists the catalog in reverse order. Real recency needs an import date per product.</p>
          <div className="product-grid">{newArrivals.map(productCard)}</div>
        </section>

        <section className="shop-section" id="best-sellers">
          <div className="section-heading"><div><span className="eyebrow blue">BEST SELLERS</span><h2>Best Sellers</h2><p>Highest-selling products.</p></div><span className="result-count">{bestSellers.length} products</span></div>
          <p className="section-note">Seed ordering — no sales data exists yet, so this is sorted by available stock, highest first, not by sales. Real best-seller ranking needs order data.</p>
          <div className="product-grid">{bestSellers.map(productCard)}</div>
        </section>

        <section className="shop-section" id="collections">
          <div className="section-heading"><div><span className="eyebrow blue">FEATURED COLLECTIONS</span><h2>Featured Collections</h2><p>Curated product groups from the catalog.</p></div></div>
          <div className="collection-grid">
            {collections.map((c) => (
              <button key={c.name} className="collection-card" onClick={() => goToCategory(c.category)}>
                <span className="collection-emoji">{c.emoji}</span><b>{c.name}</b><p>{c.blurb}</p><small>{c.items.length === 0 ? "No products yet" : `${c.items.length} product${c.items.length === 1 ? "" : "s"}`}</small>
              </button>
            ))}
          </div>
        </section>

        <section className="shop-section" id="products">
          <div className="section-heading"><div><span className="eyebrow blue">THE NED SPEND EDIT</span><h2>Find something you love</h2><p>Explore popular picks across our favorite categories.</p></div><span className="result-count">{filtered.length} products</span></div>
          {!liveCatalog && <p className="seed-banner">Seed catalog — these {products.length} bundles are sample listings from Dec 2026 research. Supplier costs are not live prices, and checkout is not connected yet.</p>}
          {liveCatalog && <p className="seed-banner">Live catalog — products loaded from Supabase.</p>}
          <div className="category-row">{[{ display: "All", supabase: "All", emoji: "✦" }, ...DISPLAY_CATEGORIES].map((c) => <button key={c.display} onClick={() => setCategory(c.supabase)} className={category === c.supabase ? "selected" : ""}><span>{c.emoji}</span>{c.display}</button>)}</div>
          <div className="product-grid">
            {filtered.filter(isInStock).map(productCard)}
            {filtered.filter((p) => !isInStock(p)).map((p) => (
              <article className="product-card out-of-stock" key={p.id}>
                <div className={`product-art ${p.tone}`}><span className="product-emoji">{p.emoji}</span></div>
                <div className="product-info"><small>{p.category}</small><h3><Link className="product-link" href={`/product/${p.id}`}>{p.name}</Link></h3><p className="product-blurb">Currently out of stock</p></div>
              </article>
            ))}
            {filtered.length === 0 && <div className="empty">No products match that search. Try another term or category.</div>}
          </div>
        </section>
      </div>
    </div>

    <section className="newsletter"><div><span className="eyebrow">A LITTLE MORE GOOD IN YOUR INBOX</span><h2>Deals, discoveries &amp; more.</h2><p>Stay in the loop as NED SPEND grows.</p></div><form onSubmit={(e) => { e.preventDefault(); showNotice("Thanks! Email sign-up will be connected soon."); }}><input type="email" required placeholder="Enter your email address" /><button className="primary">Join us</button></form></section>
    <footer>
      <div className="footer-columns">
        <div className="footer-brand">
          <Image src="/ned-spend-logo.png" alt="NED SPEND" width={40} height={40} />
          <div><b>NED SPEND</b><small>Shop More. Spend Less.</small></div>
        </div>
        <div className="footer-col"><b>Shop</b>{DISPLAY_CATEGORIES.slice(0, 4).map((c) => <Link key={c.display} href={`/category/${c.slug}`}>{c.display}</Link>)}<Link href="/category/car-accessories">Automotive</Link><Link href="/">All Categories</Link></div>
        <div className="footer-col"><b>Customer service</b><button onClick={() => showNotice("Contact support is coming soon.")}>Contact us</button><button onClick={() => showNotice("Shipping information will be published before launch.")}>Shipping</button><button onClick={() => showNotice("Returns information will be published before launch.")}>Returns</button><button onClick={() => showNotice("Help center is coming soon.")}>Help</button></div>
        <div className="footer-col"><b>Policies</b><button onClick={() => showNotice("Policies will be published before launch.")}>Privacy policy</button><button onClick={() => showNotice("Policies will be published before launch.")}>Terms of service</button><button onClick={() => showNotice("Policies will be published before launch.")}>Returns &amp; refunds</button><Link href="/seller">Seller center</Link><Link href="/supplier">Supplier dashboard</Link><Link href="/admin/inventory">Inventory (admin, seed data)</Link></div>
      </div>
      <p>© 2026 NED SPEND. All rights reserved.</p>
    </footer>
    {notice && <div className="toast">{notice}</div>}
    {cartOpen && <div className="overlay" onClick={() => setCartOpen(false)}><aside className="cart-drawer" onClick={(e) => e.stopPropagation()}><div className="drawer-head"><div><small>YOUR SHOPPING BAG</small><h2>Cart ({count})</h2></div><button className="icon-btn" onClick={() => setCartOpen(false)}><X /></button></div>
      {count === 0 ? <div className="empty-cart"><span>🛍️</span><h3>Your cart is waiting</h3><p>Add something you love and it will show up here.</p><button className="primary" onClick={() => setCartOpen(false)}>Continue shopping</button></div> : <>
        <div className="cart-items">{products.filter((p) => cart[p.id] > 0).map((p) => <div className="cart-item" key={p.id}><div className={`mini-art ${p.tone}`}>{p.emoji}</div><div className="cart-desc"><b>{p.name}</b><strong>${p.price.toFixed(2)}</strong><div className="quantity"><button onClick={() => change(p.id, -1)}><Minus size={13} /></button><span>{cart[p.id]}</span><button onClick={() => change(p.id, 1)}><Plus size={13} /></button></div></div><button className="remove" onClick={() => setCart((c) => ({ ...c, [p.id]: 0 }))}>Remove</button></div>)}</div>
        <div className="cart-summary"><div><span>Subtotal</span><b>${subtotal.toFixed(2)}</b></div><small>Shipping, taxes and payment options will be calculated at checkout.</small><Link className="primary full" href="/checkout">Continue to checkout</Link></div></>}
    </aside></div>}
  </main>;
}
