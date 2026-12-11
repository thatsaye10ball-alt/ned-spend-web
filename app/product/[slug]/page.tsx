// NED SPEND — product detail page (seed data, public data only).
//
// Server component: reads ONLY lib/seed-products.ts (no supplier costs,
// no supplier names). Shows images (emoji art, same as the homepage
// cards), description, contents, price, delivery estimate and stock
// state, and an add-to-cart button that shares the homepage cart via
// localStorage. Checkout is NOT connected: the cart is a shopping list
// only until Stripe/payments land.
//
// Styling: Tailwind utilities + shared ui components. The art area
// uses the shared .card-art tile in globals.css (Shopco-style square
// tile); related products use the shared components/product-card.tsx.

import { BrandLogo } from "../../../components/brand-logo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ShieldCheck, Truck, ArrowLeft, Check, RotateCcw, ChevronRight, Star } from "lucide-react";
import { SEED_PRODUCTS } from "../../../lib/seed-products";
import { fetchActiveProductsWithStock } from "../../../lib/supabase";
import { mergeLiveCatalog } from "../../../lib/live-catalog";
import { getInventoryStatus } from "../../../lib/catalog";
import { discountPercent } from "../../../lib/product-display";
import AddToCartButton from "./AddToCartButton";
import StickyAddToCart from "./StickyAddToCart";
import WishlistButton from "./WishlistButton";
import { ProductGallery } from "../../../components/product-gallery";
import { Button } from "../../../components/ui/button";
import { StockBadge } from "../../../components/ui/stock-badge";
import { ProductCard, type ProductCardData } from "../../../components/product-card";
import { FlagNote, SeedBanner } from "../../../components/ui/page-shell";
import { siteMetadata } from "../../../lib/site";
import { stripeTestEnabled } from "../../../lib/stripe-server";

export function generateStaticParams() {
  return SEED_PRODUCTS.map((p) => ({ slug: p.slug }));
}

export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: { params: { slug: string } }) {
  const product = mergeLiveCatalog(await fetchActiveProductsWithStock()).find((p) => p.slug === params.slug);
  if (!product) return siteMetadata({ title: "Product not found", description: "That product does not exist on NED SPEND.", path: "/" });
  return siteMetadata({
    title: product.name,
    description: `${product.blurb} $${product.price.toFixed(2)} at NED SPEND — shipped direct from the supplier.`,
    path: `/product/${product.slug}`,
  });
}

export default async function ProductDetailPage({ params }: { params: { slug: string } }) {
  const catalog = mergeLiveCatalog(await fetchActiveProductsWithStock());
  const product = catalog.find((p) => p.slug === params.slug);
  if (!product) notFound();

  const stockConfirmed = product.stockConfirmed === true;
  const inStock = !stockConfirmed || product.availableStock > 0;
  const lowStock = stockConfirmed && inStock && product.availableStock < 10;
  const stripeTest = stripeTestEnabled();
  const status = getInventoryStatus(product);
  const discount = discountPercent(product.price, product.compareAtPrice);
  // "You may also like" — other seed products, link-only cards
  // (OneStopShop's hideButtonActions pattern: no add-to-cart here,
  // the shopper goes to the product page to add it).
  const related: ProductCardData[] = catalog.filter((p) => p.slug !== product.slug)
    .slice(0, 4)
    .map((p) => ({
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
    }));

  return (
    <main>
      <div className="bg-brand-pale py-2 text-center text-xs text-[#31527f]">
        Welcome to NED SPEND <span className="px-2 text-[#9cb5dc]">•</span> Great finds. Everyday value.
      </div>
      <header className="flex h-[86px] items-center gap-6 border-b border-brand-line bg-white px-8 max-[640px]:h-auto max-[640px]:min-h-[72px] max-[640px]:flex-wrap max-[640px]:px-3.5">
        <BrandLogo priority />
      </header>
      <div className="mx-auto max-w-store px-4 pb-16 pt-6 max-[767px]:pb-44 sm:px-8">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-sm">
          <Link href="/" className="inline-flex items-center gap-1 text-brand no-underline hover:underline">
            <ArrowLeft size={14} /> All products
          </Link>
          <ChevronRight size={14} className="text-[#9ba5b2]" aria-hidden="true" />
          <Link
            href={`/category/${product.category.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
            className="text-brand no-underline hover:underline"
          >
            {product.category}
          </Link>
          <ChevronRight size={14} className="text-[#9ba5b2]" aria-hidden="true" />
          <span className="font-bold text-[#25344c]" aria-current="page">{product.name}</span>
        </nav>
        <SeedBanner>
          Pre-launch listing — availability and delivery are being confirmed with the supplier. Stripe test checkout is being set up; no real payment is taken yet.
        </SeedBanner>
        <div className="mt-[18px] grid grid-cols-1 items-start gap-9 max-[640px]:gap-[18px] md:grid-cols-2 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)_300px]">
          <ProductGallery
            name={product.name}
            emoji={product.emoji}
            tone={product.tone}
            tag={product.tag}
            images={product.images}
            imageAltTexts={product.imageAltTexts}
            contents={product.contents}
            category={product.category}
          />
          <div>
            <small className="text-[11px] font-bold uppercase tracking-[1.2px] text-brand">{product.category}</small>
            <h1 className="my-2 font-display text-[32px] font-extrabold leading-tight tracking-[-0.8px] text-[#142a4c] max-[640px]:text-[26px]">
              {product.name}
            </h1>
            <p className="text-[13px] leading-relaxed text-muted">{product.blurb}</p>
            <div className="my-4 rounded-[14px] border border-[#dbe7fb] bg-brand-pale p-4">
              <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                <span className="w-full text-[10px] font-extrabold uppercase tracking-[1.2px] text-muted">Selling price</span>
                <strong className="text-[36px] font-extrabold tabular-nums tracking-[-0.5px] text-[#172b4a]">${product.price.toFixed(2)}</strong>
                {product.compareAtPrice > product.price && (
                  <span className="text-sm text-muted">List price <del className="tabular-nums">${product.compareAtPrice.toFixed(2)}</del></span>
                )}
                {discount >= 1 && (
                  <span className="rounded-full bg-[#ff3333]/10 px-2.5 py-1 text-[11px] font-bold text-[#ff3333]">
                    -{discount}%
                  </span>
                )}
                {product.compareAtPrice > product.price && (
                  <span className="text-sm font-bold text-[#1d7a3a]">Save ${(product.compareAtPrice - product.price).toFixed(2)}</span>
                )}
              </div>

              <div className="mt-3 flex flex-col gap-2 text-xs text-[#456184]">
                <span className="flex flex-wrap items-center gap-2">
                  <StockBadge info={status} />
                  {stockConfirmed && inStock && (
                    <span>{lowStock ? `Only ${product.availableStock} left in stock` : "In stock"}</span>
                  )}
                  {!stockConfirmed && <span>Availability checking — confirmed before any order ships</span>}
                </span>
                {status.status === "checking" && <FlagNote>⚠ {status.detail}</FlagNote>}
                <span className="flex items-center gap-1.5">
                  <Truck size={15} className="shrink-0 text-brand" />
                  {inStock
                    ? product.deliveryDaysMax > 0 ? `Estimated delivery ${product.deliveryDaysMin}–${product.deliveryDaysMax} days, shipped direct from the supplier` : "Shipped direct from the supplier — delivery estimate confirmed at checkout"
                    : "Currently out of stock"}
                </span>
                <span className="flex items-center gap-1.5">
                  <ShieldCheck size={15} className="shrink-0 text-brand" /> {stripeTest ? "Secure checkout via Stripe (test mode — no real money)." : "Secure shopping — Stripe test checkout being set up; payment stays disabled until test keys are configured."}
                </span>
              </div>
            </div>
          </div>
          <aside id="buy-box" className="rounded-[14px] border border-brand-line bg-white p-4 shadow-[0_1px_3px_rgba(26,63,112,0.05)] md:col-span-2 xl:col-span-1">
            <strong className="text-[26px] font-extrabold tabular-nums text-[#172b4a]">${product.price.toFixed(2)}</strong>
            <p className="m-0 mt-1 flex items-center gap-1.5 text-xs text-[#456184]"><Truck size={14} className="text-brand" /> {product.deliveryDaysMax > 0 ? `Delivery estimate ${product.deliveryDaysMin}–${product.deliveryDaysMax} days, supplier-direct` : "Delivery estimate confirmed at checkout, supplier-direct"}</p>
            <p className="m-0 mt-1 text-xs font-bold text-[#1d7a3a]">{stockConfirmed ? (inStock ? "In stock" : "Out of stock") : "Availability checking"}</p>
            <div className="mt-3">
              {inStock ? <AddToCartButton slug={product.slug} name={product.name} price={product.price} stripeTestEnabled={stripeTest} /> : <Button className="w-full" disabled>Out of stock</Button>}
            </div>
            <div className="mt-2"><WishlistButton slug={product.slug} name={product.name} /></div>
            <p className="m-0 mt-3 flex items-center gap-1.5 text-[11px] text-muted"><ShieldCheck size={13} className="text-brand" /> {stripeTest ? "Secure checkout via Stripe (test mode)." : "Stripe test checkout being set up."}</p>
          </aside>
        </div>
        <section className="mt-10">
          <h2 className="my-2 font-display text-xl font-extrabold text-ink">About this item</h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[13px] leading-relaxed text-muted">
            <li>{product.blurb}</li>
            {product.contents.length > 0 && <li>Includes: {product.contents.join(", ")}.</li>}
            <li>Shipped direct from the supplier — NED SPEND never handles the package; tracking shows in your account once shipped.</li>
            <li>No fake ratings or reviews: feedback appears only from verified purchases.</li>
          </ul>
        </section>
        {product.contents.length > 0 && (<section className="mt-10">
          <h2 className="my-2 font-display text-xl font-extrabold text-ink">What&apos;s in the bundle</h2>
          <ul className="mt-3 grid list-none grid-cols-1 gap-2.5 p-0 sm:grid-cols-2">
            {product.contents.map((item) => (
              <li
                key={item}
                className="flex items-center gap-2.5 rounded-[12px] border border-brand-line bg-white px-3.5 py-3 text-[13px] font-bold text-[#25344c] shadow-[0_1px_3px_rgba(26,63,112,0.05)]"
              >
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#e7f6ec] text-[#1d7a3a]">
                  <Check size={14} />
                </span>
                {item}
              </li>
            ))}
          </ul>
          {product.flags?.map((flag) => (
            <FlagNote key={flag}>⚠ {flag}</FlagNote>
          ))}
        </section>)}
        <section className="mt-10">
          <h2 className="my-2 font-display text-xl font-extrabold text-ink">Product details</h2>
          <dl className="mt-3 overflow-hidden rounded-[14px] border border-brand-line bg-white text-[13px]">
            {[
              ["Quantity", "1 bundle"],
              ["What's included", product.contents.length ? product.contents.join(", ") : "Confirmed at listing"],
              ["Dimensions", "Confirm with supplier — not listed yet"],
              ["Materials", "Confirm with supplier — not listed yet"],
              ["Specifications", `${product.category} · SKU ${product.slug}`],
              ["Shipping", product.deliveryDaysMax > 0 ? `Estimate ${product.deliveryDaysMin}–${product.deliveryDaysMax} days, shipped direct from the supplier; confirmed at checkout` : "Confirmed at checkout, shipped direct from the supplier"],
              ["Stock", stockConfirmed ? (inStock ? "In stock" : "Out of stock") : "Availability checking — unconfirmed until supplier sync"],
              ["Returns", "Request from your account order page; reviewed before any refund is marked complete"],
            ].map(([k, v], i) => (
              <div key={k} className={`grid grid-cols-[160px_1fr] gap-3 px-4 py-3 max-[640px]:grid-cols-[110px_1fr] ${i % 2 ? "bg-brand-pale/60" : ""}`}>
                <dt className="font-extrabold text-[#25344c]">{k}</dt>
                <dd className="m-0 text-muted">{v}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section className="mt-10">
          <h2 className="my-2 font-display text-xl font-extrabold text-ink">Customer reviews</h2>
          <div className="mt-3 rounded-[14px] border border-dashed border-[#c3d6f7] bg-brand-pale px-5 py-7 text-center">
            <span className="inline-flex gap-1 text-[#c3d6f7]" aria-hidden="true">
              {[0, 1, 2, 3, 4].map((i) => <Star key={i} size={20} />)}
            </span>
            <p className="m-0 mt-2 font-display text-[15px] font-extrabold text-[#142a4c]">No reviews yet</p>
            <p className="mx-auto mb-0 mt-1 max-w-[440px] text-xs leading-relaxed text-muted">
              Reviews appear here only from verified purchases. We never invent ratings, review counts or testimonials.
            </p>
          </div>
        </section>
        <section className="mt-10">
          <h2 className="my-2 font-display text-xl font-extrabold text-ink">Delivery &amp; returns</h2>
          <div className="mt-3 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div className="rounded-[14px] border border-brand-line bg-white p-5 shadow-[0_1px_3px_rgba(26,63,112,0.05)]">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-brand-soft text-brand">
                <Truck size={22} />
              </span>
              <b className="mt-3 block text-[13px] text-[#142a4c]">Shipped direct to you</b>
              <p className="m-0 mt-1 text-[12px] leading-relaxed text-muted">
                {product.deliveryDaysMax > 0 ? `Estimated delivery ${product.deliveryDaysMin}–${product.deliveryDaysMax} days from the supplier.` : "Delivery estimate is confirmed at checkout."} No supplier is contacted until payment is verified, and tracking shows in
                your account once an order ships.
              </p>
            </div>
            <div className="rounded-[14px] border border-brand-line bg-white p-5 shadow-[0_1px_3px_rgba(26,63,112,0.05)]">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-brand-soft text-brand">
                <RotateCcw size={22} />
              </span>
              <b className="mt-3 block text-[13px] text-[#142a4c]">Returns, reviewed fairly</b>
              <p className="m-0 mt-1 text-[12px] leading-relaxed text-muted">
                Returns are requested from your account&apos;s order page once an order exists and go
                to pending review once an order exists. Stripe test checkout is being set up; no real payment is taken yet.
              </p>
            </div>
          </div>
        </section>
        <section className="mt-12">
          <div className="text-center">
            <span className="text-[10px] font-extrabold uppercase tracking-[1.4px] text-brand">More to explore</span>
            <h2 className="my-2 font-display text-[28px] font-extrabold capitalize tracking-[-0.8px] text-ink">
              You may also like
            </h2>
          </div>
          <div className="mt-6 grid grid-cols-4 gap-5 max-[900px]:grid-cols-3 max-[640px]:grid-cols-2 max-[640px]:gap-2.5">
            {related.map((r) => (
              <ProductCard key={r.id} product={r} />
            ))}
          </div>
        </section>
      </div>
      <footer className="flex items-center justify-between border-t border-brand-line px-8 py-6 text-[10px] text-[#8290a2] max-[640px]:flex-wrap max-[640px]:gap-4 max-[640px]:px-3.5">
        <BrandLogo variant="footer" />
        <p className="m-0">© 2026 NED SPEND. All rights reserved.</p>
        <div className="flex gap-[18px]"><Link href="/" className="text-[#5d6e84] no-underline hover:text-brand">Shop</Link><Link href="/policies/shipping" className="text-[#5d6e84] no-underline hover:text-brand">Shipping</Link><Link href="/policies/returns" className="text-[#5d6e84] no-underline hover:text-brand">Returns</Link><Link href="/help" className="text-[#5d6e84] no-underline hover:text-brand">Help</Link></div>
      </footer>
      {inStock && (
        <StickyAddToCart
          slug={product.slug}
          name={product.name}
          price={product.price}
          compareAtPrice={product.compareAtPrice}
        />
      )}
    </main>
  );
}
