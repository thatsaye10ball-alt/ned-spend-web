// NED SPEND — category page (Milestone 4).
//
// One page per Supabase category (migration 0001 seeds 8). Server
// component: resolves the slug, 404s on an unknown slug, and hands the
// seed catalog to the client filter UI. When Supabase holds live
// products, the client keeps the seed list until the live catalog is
// confirmed — same fallback as the homepage (lib/supabase.ts).
// No supplier costs anywhere on this page.
//
// Styling: Tailwind utilities + shared page shell. The header/footer
// chrome matches the homepage (logo top left, teddy bear in the logo
// only).

import { notFound } from "next/navigation";
import Link from "next/link";
import { BrandLogo } from "../../../components/brand-logo";
import { CategoryArt, CategoryChip } from "../../../components/category-art";
import { fetchActiveProductsWithStock } from "../../../lib/supabase";
import { mergeLiveCatalog } from "../../../lib/live-catalog";
import { CATEGORIES, getCategoryBySlug, categorySlugForProduct } from "../../../lib/catalog";
import CategoryClient from "./CategoryClient";
import { SeedBanner } from "../../../components/ui/page-shell";
import { siteMetadata } from "../../../lib/site";

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ slug: c.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }) {
  const category = getCategoryBySlug(params.slug);
  if (!category) return siteMetadata({ title: "Category not found", description: "That category does not exist on NED SPEND.", path: "/#departments" });
  return siteMetadata({
    title: category.name,
    description: `Shop ${category.name} at NED SPEND. Discover more, spend less — everyday essentials shipped direct from trusted suppliers.`,
    path: `/category/${category.slug}`,
  });
}

export const dynamic = "force-dynamic";
export const dynamicParams = false; // fixed 8 categories: unknown slug = real 404
export default async function CategoryPage({ params }: { params: { slug: string } }) {
  const category = getCategoryBySlug(params.slug);
  if (!category) notFound();

  const rows = await fetchActiveProductsWithStock();
  const products = mergeLiveCatalog(rows).filter((p) => categorySlugForProduct(p) === category.slug).map((p) => ({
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
      <div className="bg-brand-pale py-2 text-center text-xs text-[#31527f]">
        Welcome to NED SPEND <span className="px-2 text-[#9cb5dc]">•</span> Shop More. Spend Less.
      </div>
      <header className="flex h-[86px] items-center gap-6 border-b border-brand-line bg-white px-8 max-[640px]:h-auto max-[640px]:min-h-[72px] max-[640px]:flex-wrap max-[640px]:px-3.5">
        <BrandLogo priority />
        <Link className="ml-auto block text-center text-[11px] font-bold text-brand no-underline hover:underline" href="/">← Back to homepage</Link>
      </header>
      <div className="mx-auto max-w-store px-4 pb-16 pt-7 sm:px-8">
        <p className="text-xs text-muted">
          <Link href="/" className="text-brand no-underline hover:underline">Home</Link> /{" "}
          <Link href="/#departments" className="text-brand no-underline hover:underline">Categories</Link> / {category.name}
        </p>
        <div className="group mt-[18px] flex items-center gap-5 overflow-hidden rounded-[20px] border border-brand-line bg-white p-4 shadow-soft sm:p-5">
          <CategoryArt slug={category.slug} iconSize={44} className="h-24 w-24 shrink-0 rounded-[16px] sm:h-28 sm:w-40" />
          <div>
            <h1 className="m-0 font-display text-[30px] font-extrabold text-[#142a4c]">{category.name}</h1>
            <p className="mt-1 text-[13px] text-muted">
              {products.length === 0
                ? "No products in this category yet — supplier feeds will add them here."
                : `${products.length} product${products.length === 1 ? "" : "s"} in this category.`}
            </p>
          </div>
        </div>
        <SeedBanner>
          {rows ? "Live catalog from Supabase. Supplier stock sync may be stale — availability is confirmed before checkout, and checkout is not connected yet." : "Seed catalog — these are sample listings from Dec 2026 research. Stock and delivery figures are estimates, not live supplier data, and checkout is not connected yet."}
        </SeedBanner>
        <CategoryClient categorySlug={category.slug} products={products} />
        <section className="mt-9">
          <h2 className="my-2 font-display text-[28px] font-extrabold tracking-[-0.8px] text-ink">Other categories</h2>
          <div className="flex gap-2.5 overflow-auto py-[23px]">
            {CATEGORIES.filter((c) => c.slug !== category.slug).map((c) => (
              <Link key={c.slug} href={`/category/${c.slug}`} className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-[#e1e9f4] bg-white px-[15px] py-[9px] text-xs text-[#4a5a70] no-underline hover:border-[#8ab3f5] hover:text-brand">
                <CategoryChip slug={c.slug} size={26} /> {c.display}
              </Link>
            ))}
          </div>
        </section>
      </div>
      <footer className="flex items-center justify-between border-t border-brand-line px-8 py-6 text-[10px] text-[#8290a2] max-[640px]:flex-wrap max-[640px]:gap-4 max-[640px]:px-3.5">
        <BrandLogo variant="footer" />
        <p className="m-0">© 2026 NED SPEND. All rights reserved.</p>
        <div className="flex gap-[18px]"><Link href="/" className="text-[#5d6e84] no-underline hover:text-brand">Shop</Link><Link href="/help" className="text-[#5d6e84] no-underline hover:text-brand">Help</Link><Link href="/policies/returns" className="text-[#5d6e84] no-underline hover:text-brand">Returns</Link></div>
      </footer>
    </main>
  );
}
