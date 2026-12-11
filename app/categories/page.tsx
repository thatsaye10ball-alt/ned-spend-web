// NED SPEND — Categories directory (distinct from Home).
//
// Home (/) is the shopping page: hero, deals, shop-all grid.
// This page is only the department directory: all 9 departments with
// live catalog counts, each linking to its own /category/[slug] page.
// No product grid here — that duplication made Home and Categories
// feel like the same page (user, 2026-12-11).
// Empty departments are honestly marked coming soon; counts exclude
// confirmed out-of-stock, unconfirmed stock still counts as listed.

import Link from "next/link";
import { BrandLogo } from "../../components/brand-logo";
import { CategoryArt } from "../../components/category-art";
import { fetchActiveProductsWithStock } from "../../lib/supabase";
import { DISPLAY_CATEGORIES, mapLiveRowToProduct, seedProducts } from "../../lib/storefront-products";
import { siteMetadata } from "../../lib/site";

export const dynamic = "force-dynamic";

export function generateMetadata() {
  return siteMetadata({
    title: "Categories",
    description: "Browse all 9 NED SPEND departments — Home & Kitchen, Pet Supplies, Car Accessories and more. Discover more, spend less.",
    path: "/categories",
  });
}

export default async function CategoriesPage() {
  const rows = await fetchActiveProductsWithStock();
  const products = rows ? rows.map(mapLiveRowToProduct) : seedProducts;
  const listed = products.filter((p) => !(p.stockConfirmed && (p.availableStock ?? 0) <= 0));
  const departments = DISPLAY_CATEGORIES.map((c) => ({
    ...c,
    count: listed.filter((p) => p.category === c.supabase).length,
  }));

  return (
    <main>
      <div className="bg-gradient-to-r from-navy via-brand-deep to-navy py-2 text-center text-[11.5px] font-semibold text-white">
        Shop More. Spend Less. <span className="px-2 text-white/40">|</span> Supplier-direct deals with tracked delivery
      </div>
      <header className="sticky top-0 z-20 flex min-h-[80px] items-center gap-4 border-b border-brand-line bg-white/95 px-8 shadow-[0_8px_28px_rgba(20,36,58,0.08)] backdrop-blur max-[640px]:min-h-[68px] max-[640px]:px-3.5">
        <BrandLogo priority />
        <nav className="ml-auto flex items-center gap-1 text-[12.5px] font-bold" aria-label="Categories page">
          <Link className="rounded-full px-3 py-2 text-ink no-underline hover:bg-brand-pale" href="/">Home</Link>
          <Link aria-current="page" className="rounded-full bg-brand-soft px-3 py-2 text-brand-deep no-underline" href="/categories">Categories</Link>
          <Link className="rounded-full px-3 py-2 text-ink no-underline hover:bg-brand-pale max-[640px]:hidden" href="/account/orders">Orders</Link>
          <Link className="rounded-full bg-brand px-3.5 py-2 text-white no-underline shadow-primary" href="/checkout">Cart</Link>
        </nav>
      </header>
      <div className="mx-auto max-w-store px-4 pb-16 pt-7 sm:px-8">
        <p className="text-xs text-muted">
          <Link href="/" className="text-brand no-underline hover:underline">Home</Link> / Categories
        </p>
        <h1 className="m-0 mt-3 font-display text-[36px] font-extrabold leading-none tracking-[-0.8px] text-ink max-[640px]:text-[30px]">Shop by Category</h1>
        <p className="mt-2 max-w-[560px] text-[14px] leading-relaxed text-muted">
          All 9 departments. Counts are live from the catalog; empty departments are honestly marked coming soon until approved supplier products arrive.
        </p>
        <div className="mt-6 grid grid-cols-3 gap-3 max-[640px]:grid-cols-2 max-[640px]:gap-2">
          {departments.map((d) => (
            <Link key={d.slug} href={`/category/${d.slug}`} className="group overflow-hidden rounded-[14px] border border-brand-line bg-white no-underline transition-all hover:-translate-y-0.5 hover:border-[#b9d2f2] hover:shadow-[0_14px_30px_rgba(20,36,58,0.14)]">
              <CategoryArt slug={d.slug} className="h-36 w-full max-[900px]:h-24 max-[640px]:h-[84px]" />
              <span className="block px-3 py-2.5 text-left">
                <b className="block truncate font-display text-[15px] font-extrabold text-ink max-[640px]:text-[13px]">{d.display}</b>
                <small className="block truncate text-[11.5px] text-muted max-[640px]:hidden">{d.subtitle}</small>
                <small className="text-[10.5px] font-bold text-brand-deep">{d.count === 0 ? "Coming soon" : `${d.count} product${d.count === 1 ? "" : "s"}`}</small>
              </span>
            </Link>
          ))}
        </div>
      </div>
      <footer className="flex items-center justify-between border-t border-brand-line px-8 py-6 text-[10px] text-[#8290a2] max-[640px]:flex-wrap max-[640px]:gap-4 max-[640px]:px-3.5">
        <BrandLogo variant="footer" />
        <p className="m-0">© 2026 NED SPEND. All rights reserved.</p>
        <div className="flex gap-[18px]">
          <Link href="/" className="text-[#5d6e84] no-underline hover:text-brand">Home</Link>
          <Link href="/help" className="text-[#5d6e84] no-underline hover:text-brand">Help</Link>
          <Link href="/policies/returns" className="text-[#5d6e84] no-underline hover:text-brand">Returns</Link>
        </div>
      </footer>
    </main>
  );
}
