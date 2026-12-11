import { deals, departments } from "@/lib/catalog";
import { Container } from "@/components/ui/container";
import { StoreShell } from "@/components/layout/store-shell";
import { Breadcrumbs } from "@/components/commerce/breadcrumbs";
import { CatalogBrowser } from "@/components/commerce/catalog-browser";
import { HomePromoBanners } from "@/components/pages/home/sections/promo-banners";

/**
 * @ployComponent
 * @ployComponentId deals-page
 * @ployComponentType page
 * @ployComponentDescription Deals and promotions at /deals: red deal banner explaining the honest-pricing rule, promo banners, then every discounted product in the CatalogBrowser sorted by biggest savings.
 * @ployComponentTags page deals promo
 * @ployComponentStatus stable
 */
export function DealsPage() {
  const list = deals();
  const departmentCount = new Set(list.map((product) => product.department)).size;

  return (
    <StoreShell>
      <Container className="deals-page pt-8 md:pt-10">
        <Breadcrumbs items={[{ label: "Today's deals" }]} />
        <header className="mt-5 rounded-card bg-ploy-accent-secondary p-7 text-ploy-text-on-accent-secondary md:p-12">
          <h1 className="font-heading typography-heading text-4xl md:text-7xl">Today's deals</h1>
          <p className="mt-3 max-w-2xl text-lg md:text-xl">
            {list.length} demo deals across {departmentCount} of {departments.length} departments. Every saving is measured against a real
            compare-at price. No countdowns, no fake scarcity.
          </p>
        </header>
      </Container>

      <HomePromoBanners />

      <Container className="mt-14 pb-4">
        <h2 className="mb-6 font-heading typography-heading text-3xl md:text-4xl">Every deal</h2>
        <CatalogBrowser products={list} initialSort="savings" emptyMessage="No deals match these filters." />
      </Container>
    </StoreShell>
  );
}
