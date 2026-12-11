import { sellers } from "@/lib/catalog";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { StoreShell } from "@/components/layout/store-shell";
import { Breadcrumbs } from "@/components/commerce/breadcrumbs";
import { SellerCard } from "@/components/commerce/seller-card";

/**
 * @ployComponent
 * @ployComponentId sellers-page
 * @ployComponentType page
 * @ployComponentDescription Seller directory at /sellers: navy intro with sell-with-us CTA, then every storefront as a SellerCard grid.
 * @ployComponentTags page sellers marketplace
 * @ployComponentStatus stable
 */
export function SellersPage() {
  return (
    <StoreShell>
      <Container className="sellers-page py-8 md:py-10">
        <Breadcrumbs items={[{ label: "Sellers" }]} />
        <header className="mt-5 flex flex-col justify-between gap-6 rounded-card bg-ploy-neutral-inverse p-7 text-ploy-text-inverse md:p-12 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <h1 className="font-heading typography-heading text-4xl md:text-6xl">Meet the sellers</h1>
            <p className="mt-3 text-lg text-ploy-text-inverse-secondary">
              {sellers.length} storefronts in one marketplace. NED SPEND Essentials is run by us; the rest are demo stores that show how independent
              sellers will look.
            </p>
          </div>
          <ButtonLink href="/about#sell" variant="white" size="lg">
            Sell on NED SPEND
          </ButtonLink>
        </header>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {sellers.map((seller) => (
            <SellerCard key={seller.slug} seller={seller} className="border border-ploy-border-primary" />
          ))}
        </div>
      </Container>
    </StoreShell>
  );
}
