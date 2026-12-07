// NED SPEND — product detail page (seed data, public data only).
//
// Server component: reads ONLY lib/seed-products.ts (no supplier costs,
// no supplier names). Shows images (emoji art, same as the homepage
// cards), description, contents, price, delivery estimate and stock
// state, and an add-to-cart button that shares the homepage cart via
// localStorage. Checkout is NOT connected: the cart is a shopping list
// only until Stripe/payments land.

import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ShieldCheck, Truck, ArrowLeft } from "lucide-react";
import { SEED_PRODUCTS, getSeedProduct } from "../../../lib/seed-products";
import { getInventoryStatus } from "../../../lib/catalog";
import AddToCartButton from "./AddToCartButton";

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
      <div className="topline">Welcome to NED SPEND <span>•</span> Great finds. Everyday value.</div>
      <header className="header">
        <Link className="brand" href="/">
          <Image src="/ned-spend-logo.png" alt="NED SPEND teddy bear logo" width={54} height={54} />
          <span>NED<span className="brand-spend">SPEND</span></span>
        </Link>
      </header>
      <div className="detail-wrap">
        <p>
          <Link href="/"><ArrowLeft size={14} /> Back to all products</Link>
        </p>
        <p className="seed-banner">
          Seed catalog — this is a sample listing from Dec 2026 research. Stock and delivery figures are estimates, not live supplier data, and checkout is not connected yet.
        </p>
        <div className="detail-grid">
          <div className={`product-art detail-art ${product.tone}`}>
            {product.tag && <span className="product-tag">{product.tag}</span>}
            <span className="product-emoji">{product.emoji}</span>
          </div>
          <div className="detail-info">
            <small>{product.category}</small>
            <h1>{product.name}</h1>
            <p className="product-blurb">{product.blurb}</p>
            <div className="price-row">
              <strong>${product.price.toFixed(2)}</strong>
              <del>${product.compareAtPrice.toFixed(2)}</del>
            </div>
            <p className={`stock-badge stock-badge--${status.status}`} title={status.detail}>
              {status.label}
            </p>
            {status.status === "checking" && <p className="admin-flag">⚠ {status.detail}</p>}
            <p className="detail-stock">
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
            <p className="detail-secure">
              <ShieldCheck size={15} /> Secure shopping — checkout will be enabled after payments are connected.
            </p>
            {inStock ? (
              <AddToCartButton slug={product.slug} name={product.name} price={product.price} />
            ) : (
              <button className="primary full detail-add" disabled>
                Out of stock
              </button>
            )}
          </div>
        </div>
        <section className="detail-contents">
          <h2>What&apos;s in the bundle</h2>
          <ul>
            {product.contents.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          {product.flags?.map((flag) => (
            <p key={flag} className="admin-flag">⚠ {flag}</p>
          ))}
        </section>
      </div>
      <footer>
        <div className="footer-brand">
          <Image src="/ned-spend-logo.png" alt="NED SPEND" width={40} height={40} />
          <div><b>NED SPEND</b><small>Shop More. Spend Less.</small></div>
        </div>
        <p>© 2026 NED SPEND. All rights reserved.</p>
        <div className="footer-links"><Link href="/">Shop</Link></div>
      </footer>
    </main>
  );
}
