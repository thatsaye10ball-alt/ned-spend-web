// NED SPEND — category page (Milestone 4).
//
// One page per Supabase category (migration 0001 seeds 8). Server
// component: resolves the slug, 404s on an unknown slug, and hands the
// seed catalog to the client filter UI. When Supabase holds live
// products, the client keeps the seed list until the live catalog is
// confirmed — same fallback as the homepage (lib/supabase.ts).
// No supplier costs anywhere on this page.

import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { SEED_PRODUCTS } from "../../../lib/seed-products";
import { CATEGORIES, getCategoryBySlug, categorySlugForProduct } from "../../../lib/catalog";
import CategoryClient from "./CategoryClient";

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ slug: c.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }) {
  const category = getCategoryBySlug(params.slug);
  if (!category) return { title: "Category not found — NED SPEND" };
  return {
    title: `${category.name} — NED SPEND`,
    description: `Shop ${category.name} at NED SPEND. Discover more, spend less.`,
  };
}

export default function CategoryPage({ params }: { params: { slug: string } }) {
  const category = getCategoryBySlug(params.slug);
  if (!category) notFound();

  const products = SEED_PRODUCTS.filter((p) => categorySlugForProduct(p) === category.slug).map((p) => ({
    slug: p.slug,
    name: p.name,
    category: p.category,
    price: p.price,
    compareAtPrice: p.compareAtPrice,
    emoji: p.emoji,
    tone: p.tone,
    tag: p.tag,
    blurb: p.blurb,
    contents: p.contents,
    availableStock: p.availableStock,
    deliveryDaysMin: p.deliveryDaysMin,
    deliveryDaysMax: p.deliveryDaysMax,
  }));

  return (
    <main>
      <div className="topline">Welcome to NED SPEND <span>•</span> Shop More. Spend Less.</div>
      <header className="header">
        <Link className="brand" href="/">
          <Image src="/ned-spend-logo.png" alt="NED SPEND teddy bear logo" width={54} height={54} />
          <span>NED<span className="brand-spend">SPEND</span></span>
        </Link>
        <Link className="details-link" href="/">← Back to homepage</Link>
      </header>
      <div className="admin-wrap">
        <p className="category-crumb">
          <Link href="/">Home</Link> / <Link href="/#departments">Categories</Link> / {category.name}
        </p>
        <div className="category-head">
          <span className="category-emoji">{category.emoji}</span>
          <div>
            <h1>{category.name}</h1>
            <p>
              {products.length === 0
                ? "No products in this category yet — supplier feeds will add them here."
                : `${products.length} product${products.length === 1 ? "" : "s"} in this category.`}
            </p>
          </div>
        </div>
        <p className="seed-banner">
          Seed catalog — these are sample listings from Dec 2026 research. Stock and delivery figures are
          estimates, not live supplier data, and checkout is not connected yet.
        </p>
        <CategoryClient categorySlug={category.slug} products={products} />
        <section className="category-others">
          <h2>Other categories</h2>
          <div className="category-row">
            {CATEGORIES.filter((c) => c.slug !== category.slug).map((c) => (
              <Link key={c.slug} href={`/category/${c.slug}`} className="category-chip">
                <span>{c.emoji}</span> {c.display}
              </Link>
            ))}
          </div>
        </section>
      </div>
      <footer>
        <div className="footer-brand">
          <Image src="/ned-spend-logo.png" alt="NED SPEND" width={40} height={40} />
          <div><b>NED SPEND</b><small>Shop More. Spend Less.</small></div>
        </div>
        <p>© 2026 NED SPEND. All rights reserved.</p>
        <div className="footer-links"><Link href="/">Shop</Link><Link href="/seller">Seller center</Link></div>
      </footer>
    </main>
  );
}
