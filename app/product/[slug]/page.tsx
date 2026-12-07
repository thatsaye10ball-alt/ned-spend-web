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
// keeps the bespoke design-system classes in globals.css.

import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ShieldCheck, Truck, ArrowLeft } from "lucide-react";
import { SEED_PRODUCTS, getSeedProduct } from "../../../lib/seed-products";
import { getInventoryStatus } from "../../../lib/catalog";
import AddToCartButton from "./AddToCartButton";
import { Button } from "../../../components/ui/button";
import { StockBadge } from "../../../components/ui/stock-badge";
import { FlagNote, SeedBanner } from "../../../components/ui/page-shell";

export function generateStaticParams() {
  return SEED_PRODUCTS.map((p) => ({ slug: p.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }) {
  const product = getSeedProduct(params.slug);
  if (!product) return { title: "Product not found — NED SPEND" };
  return {
    title: `${product.name} — NED SPEND`,
    description: product.blurb,
  };
}

export default function ProductDetailPage({ params }: { params: { slug: string } }) {
  const product = getSeedProduct(params.slug);
  if (!product) notFound();

  const inStock = product.availableStock > 0;
  const lowStock = inStock && product.availableStock < 10;
  const status = getInventoryStatus(product);

  return (
    <main>
      <div className="bg-brand-pale py-2 text-center text-xs text-[#31527f]">
        Welcome to NED SPEND <span className="px-2 text-[#9cb5dc]">•</span> Great finds. Everyday value.
      </div>
      <header className="flex h-[86px] items-center gap-6 border-b border-brand-line bg-white px-8 max-[640px]:h-auto max-[640px]:min-h-[72px] max-[640px]:flex-wrap max-[640px]:px-3.5">
        <Link className="flex items-center gap-2 whitespace-nowrap font-display text-[22px] font-extrabold tracking-tight text-[#0b4cb8] no-underline" href="/">
          <Image src="/ned-spend-logo.png" alt="NED SPEND teddy bear logo" width={54} height={54} className="h-[54px] w-[54px] rounded-[13px] object-cover" />
          <span>NED<span className="text-brand">SPEND</span></span>
        </Link>
      </header>
      <div className="mx-auto max-w-store px-4 pb-16 pt-6 sm:px-8">
        <p>
          <Link href="/" className="inline-flex items-center gap-1 text-sm text-brand no-underline hover:underline">
            <ArrowLeft size={14} /> Back to all products
          </Link>
        </p>
        <SeedBanner>
          Seed catalog — this is a sample listing from Dec 2026 research. Stock and delivery figures are estimates, not live supplier data, and checkout is not connected yet.
        </SeedBanner>
        <div className="mt-[18px] grid grid-cols-1 gap-9 max-[640px]:gap-[18px] md:grid-cols-2">
          <div className={`product-art detail-art ${product.tone} rounded-[16px] border border-brand-line shadow-[0_1px_3px_rgba(26,63,112,0.05)]`}>
            {product.tag && <span className="product-tag">{product.tag}</span>}
            <span className="product-emoji">{product.emoji}</span>
          </div>
          <div>
            <small className="text-[11px] text-[#8490a1]">{product.category}</small>
            <h1 className="my-2 font-display text-[30px] font-extrabold tracking-[-0.8px] text-[#142a4c] max-[640px]:text-2xl">
              {product.name}
            </h1>
            <p className="text-[11px] leading-relaxed text-muted">{product.blurb}</p>
            <div className="my-3 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <strong className="text-[28px] font-extrabold tracking-[-0.5px] text-[#172b4a]">${product.price.toFixed(2)}</strong>
              <del className="text-sm text-[#9ba5b2]">${product.compareAtPrice.toFixed(2)}</del>
              {product.compareAtPrice > product.price && (
                <span className="rounded-full bg-[#e7f6ec] px-2.5 py-1 text-[11px] font-bold text-[#1d7a3a]">
                  You save ${(product.compareAtPrice - product.price).toFixed(2)} (
                  {Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)}% off)
                </span>
              )}
            </div>
            <StockBadge info={status} className="mb-2" />
            {status.status === "checking" && <FlagNote>⚠ {status.detail}</FlagNote>}
            <p className="my-2.5 flex items-center gap-1.5 text-xs text-[#456184]">
              {inStock ? (
                <>
                  <Truck size={15} /> Estimated delivery {product.deliveryDaysMin}–{product.deliveryDaysMax} days
                  {" · "}
                  {lowStock
                    ? `Only ${product.availableStock} left in stock`
                    : `${product.availableStock} in stock`}
                </>
              ) : (
                "Currently out of stock"
              )}
            </p>
            <p className="my-2.5 flex items-center gap-1.5 text-xs text-[#456184]">
              <ShieldCheck size={15} /> Secure shopping — checkout will be enabled after payments are connected.
            </p>
            {inStock ? (
              <AddToCartButton slug={product.slug} name={product.name} price={product.price} />
            ) : (
              <Button className="mt-1 w-full" disabled>
                Out of stock
              </Button>
            )}
          </div>
        </div>
        <section className="mt-9">
          <h2 className="my-2 font-display text-xl font-extrabold text-ink">What&apos;s in the bundle</h2>
          <ul className="text-[13px] leading-[1.9] text-[#4a5a70]">
            {product.contents.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          {product.flags?.map((flag) => (
            <FlagNote key={flag}>⚠ {flag}</FlagNote>
          ))}
        </section>
      </div>
      <footer className="flex items-center justify-between border-t border-brand-line px-8 py-6 text-[10px] text-[#8290a2] max-[640px]:flex-wrap max-[640px]:gap-4 max-[640px]:px-3.5">
        <div className="flex items-center gap-2 text-[#164da9]">
          <Image src="/ned-spend-logo.png" alt="NED SPEND" width={40} height={40} className="h-10 w-10 rounded-lg object-cover" />
          <div><b className="block">NED SPEND</b><small className="mt-0.5 block text-[#8190a4]">Shop More. Spend Less.</small></div>
        </div>
        <p className="m-0">© 2026 NED SPEND. All rights reserved.</p>
        <div className="flex gap-[18px]"><Link href="/" className="text-[#5d6e84] no-underline hover:text-brand">Shop</Link></div>
      </footer>
    </main>
  );
}
