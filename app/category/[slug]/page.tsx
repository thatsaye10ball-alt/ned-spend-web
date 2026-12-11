// NED SPEND — category page (Milestone 4).
//
// Complete pages for all 9 storefront departments (empty = coming soon). Server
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
  if (!category) return siteMetadata({ title: "Category not found", description: "That category does not exist on NED SPEND.", path: "/categories" });
  return siteMetadata({
    title: category.name,
    description: `Shop ${category.name} at NED SPEND. Discover more, spend less — everyday essentials shipped direct from trusted suppliers.`,
    path: `/category/${category.slug}`,
  });
}

export const dynamic = "force-dynamic";
export const dynamicParams = true; // 9 departments + legacy fashion alias; unknown slug = real 404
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
    images: p.images,
    imageAltTexts: p.imageAltTexts,
    availableStock: p.availableStock,
    stockConfirmed: p.stockConfirmed,
    deliveryDaysMin: p.deliveryDaysMin,
    deliveryDaysMax: p.deliveryDaysMax,
  }));

  return (
    <main>
      <div className="bg-gradient-to-r from-navy via-brand-deep to-navy py-2 text-center text-[11.5px] font-semibold text-white">
        Shop More. Spend Less. <span className="px-2 text-white/40">|</span> Supplier-direct deals with tracked delivery
      </div>
      <header className="sticky top-0 z-20 flex min-h-[80px] items-center gap-4 border-b border-brand-line bg-white/95 px-8 shadow-[0_8px_28px_rgba(20,36,58,0.08)] backdrop-blur max-[640px]:min-h-[68px] max-[640px]:px-3.5">
        <BrandLogo priority />
        <nav className="ml-auto flex items-center gap-1 text-[12.5px] font-bold" aria-label="Category page">
          <Link className="rounded-full px-3 py-2 text-ink no-underline hover:bg-brand-pale" href="/">Home</Link>
          <Link className="rounded-full px-3 py-2 text-ink no-underline hover:bg-brand-pale" href="/categories">Categories</Link>
          <Link className="rounded-full px-3 py-2 text-ink no-underline hover:bg-brand-pale max-[640px]:hidden" href="/wishlist">Saved</Link>
          <Link className="rounded-full px-3 py-2 text-ink no-underline hover:bg-brand-pale" href="/account/orders">Orders</Link>
          <Link className="rounded-full bg-brand px-3.5 py-2 text-white no-underline shadow-primary" href="/checkout">Cart</Link>
        </nav>
      </header>
      <div className="no-scrollbar flex gap-2 overflow-x-auto border-b border-brand-line bg-white px-3 py-2.5" aria-label="All departments">
        {CATEGORIES.map((c) => (
          <Link key={c.slug} href={`/category/${c.slug}`} aria-current={c.slug === category.slug ? "page" : undefined} className={`flex shrink-0 items-center gap-2 rounded-full border py-1.5 pl-1.5 pr-3 text-[12px] font-bold no-underline active:scale-[0.97] ${c.slug === category.slug ? "border-brand bg-brand text-white" : "border-brand-line bg-brand-pale text-ink"}`}>
            <CategoryChip slug={c.slug} size={28} /> {c.display}
          </Link>
        ))}
      </div>
      <div className="mx-auto max-w-store px-4 pb-16 pt-7 sm:px-8">
        <p className="text-xs text-muted">
          <Link href="/" className="text-brand no-underline hover:underline">Home</Link> /{" "}
          <Link href="/categories" className="text-brand no-underline hover:underline">Categories</Link> / {category.name}
        </p>
        <div className="group relative mt-[18px] overflow-hidden rounded-[24px] border border-navy/10 bg-gradient-to-br from-navy via-[#123a6b] to-brand-deep p-5 text-white shadow-[0_22px_48px_rgba(20,36,58,0.20)] sm:p-7">
          <div className="relative z-10 max-w-[620px]">
            <span className="rounded-full bg-white/10 px-3 py-1 text-[10px] font-extrabold uppercase tracking-[1.4px] text-[#bcd9ff] ring-1 ring-white/15">NED SPEND Department</span>
            <h1 className="m-0 mt-3 font-display text-[36px] font-extrabold leading-none tracking-[-0.8px] max-[640px]:text-[30px]">{category.name}</h1>
            <p className="mt-2 text-[14px] leading-relaxed text-white/75">{category.subtitle}</p>
            <p className="mt-3 w-fit rounded-full bg-white px-3 py-1 text-[12px] font-extrabold text-brand-deep">
              {products.length === 0 ? "Coming soon — approved supplier products on the way" : `${products.length} product${products.length === 1 ? "" : "s"} available to browse`}
            </p>
          </div>
          <CategoryArt slug={category.slug} iconSize={44} className="absolute -right-4 bottom-0 top-0 hidden w-[42%] opacity-95 sm:block" />
        </div>
        <SeedBanner>
          {rows ? "Live catalog from Supabase. Supplier stock sync is stale, so availability is checking; live checkout stays off during Stripe test setup." : "Seed catalog — these are sample listings from Dec 2026 research. Stock is unconfirmed, delivery figures are estimates, and live checkout stays off during Stripe test setup."}
        </SeedBanner>
        <CategoryClient categorySlug={category.slug} categoryName={category.name} products={products} />
        <section className="mt-9">
          <h2 className="my-2 font-display text-[28px] font-extrabold tracking-[-0.8px] text-ink">Shop all 9 departments</h2>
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
        <div className="flex gap-[18px]"><Link href="/" className="text-[#5d6e84] no-underline hover:text-brand">Home</Link><Link href="/help" className="text-[#5d6e84] no-underline hover:text-brand">Help</Link><Link href="/policies/returns" className="text-[#5d6e84] no-underline hover:text-brand">Returns</Link></div>
      </footer>
    </main>
  );
}
