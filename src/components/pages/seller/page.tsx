import { BadgeCheck } from "lucide-react";
import { getDepartment, getSeller, productsBySeller, sellers, savings } from "@/lib/catalog";
import { Container } from "@/components/ui/container";
import { StoreShell } from "@/components/layout/store-shell";
import { Breadcrumbs } from "@/components/commerce/breadcrumbs";
import { CatalogBrowser } from "@/components/commerce/catalog-browser";
import { DemoTag } from "@/components/commerce/demo-tag";
import { SellerCard } from "@/components/commerce/seller-card";

/**
 * @ployComponent
 * @ployComponentId seller-storefront-page
 * @ployComponentType page
 * @ployComponentDescription Seller storefront at /sellers/{slug}: cover banner, store avatar and name (first-party badge or Demo tag), tagline, about text, department links and facts (product count, deals count), then the store's products in the CatalogBrowser, then other stores.
 * @ployComponentTags page sellers storefront marketplace
 * @ployComponentStatus stable
 */
export function SellerStorefrontPage({ slug }: { slug: string }) {
  const seller = getSeller(slug) ?? sellers[0];
  const list = productsBySeller(seller.slug);
  const dealCount = list.filter((product) => savings(product)).length;
  const others = sellers.filter((entry) => entry.slug !== seller.slug).slice(0, 4);

  return (
    <StoreShell>
      <Container className="seller-page py-8 md:py-10">
        <Breadcrumbs items={[{ label: "Sellers", href: "/sellers" }, { label: seller.name }]} />

        <div className="relative mt-5 h-48 overflow-hidden rounded-card bg-ploy-neutral-primary-s3 md:h-72">
          <img src={seller.cover} alt="" className="size-full object-cover" />
        </div>

        <header className="relative flex flex-col gap-6 px-2 md:px-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:gap-6">
            <img
              src={seller.cover}
              alt=""
              className="-mt-12 size-24 shrink-0 rounded-full border-4 border-ploy-background-primary object-cover shadow-lg md:-mt-16 md:size-32"
            />
            <div className="md:pt-4">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-heading typography-heading text-3xl md:text-5xl">{seller.name}</h1>
                {seller.firstParty ? (
                  <span className="inline-flex items-center gap-1 rounded-button bg-ploy-accent-primary-50 px-3 py-1 text-sm font-semibold text-ploy-accent-primary">
                    <BadgeCheck className="size-4" aria-hidden="true" />
                    Run by NED SPEND
                  </span>
                ) : (
                  <DemoTag tone="dark" label="Demo seller" />
                )}
              </div>
              <p className="mt-1 text-lg text-ploy-text-secondary">{seller.tagline}</p>
            </div>
          </div>
          <dl className="flex gap-8">
            <div>
              <dt className="text-sm text-ploy-text-secondary">Products</dt>
              <dd className="font-heading text-3xl font-bold">{list.length}</dd>
            </div>
            <div>
              <dt className="text-sm text-ploy-text-secondary">On sale</dt>
              <dd className="font-heading text-3xl font-bold text-ploy-accent-secondary">{dealCount}</dd>
            </div>
          </dl>
        </header>

        <div className="mt-8 grid gap-6 rounded-card bg-ploy-neutral-primary-s2 p-6 md:grid-cols-3 md:p-8">
          <div className="md:col-span-2">
            <h2 className="text-lg font-bold">About this store</h2>
            <p className="mt-2 text-base text-ploy-text-secondary">{seller.about}</p>
          </div>
          <div>
            <h2 className="text-lg font-bold">Shops in</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {seller.departments.map((departmentSlug) => (
                <li key={departmentSlug}>
                  <a
                    href={`/c/${departmentSlug}`}
                    className="block rounded-button bg-ploy-neutral-primary-s0 px-3.5 py-1.5 text-sm font-semibold hover:text-ploy-accent-primary"
                  >
                    {getDepartment(departmentSlug)?.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <section className="mt-12">
          <h2 className="mb-6 font-heading typography-heading text-3xl">All products from {seller.name}</h2>
          <CatalogBrowser products={list} showSellerFilter={false} emptyMessage="This store has no products that match." />
        </section>

        <section className="mt-16">
          <h2 className="mb-6 font-heading typography-heading text-3xl">More stores to browse</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {others.map((entry) => (
              <SellerCard key={entry.slug} seller={entry} className="border border-ploy-border-primary" />
            ))}
          </div>
        </section>
      </Container>
    </StoreShell>
  );
}
