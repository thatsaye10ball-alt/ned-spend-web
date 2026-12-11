import { sellers } from "@/lib/catalog";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { SellerCard } from "@/components/commerce/seller-card";

/**
 * @ployComponent
 * @ployComponentId home-seller-spotlight
 * @ployComponentType section
 * @ployComponentDescription Navy marketplace band: heading and copy about shopping independent sellers with CTAs to the seller directory and the sell-with-us page, then four seller storefront cards.
 * @ployComponentTags homepage sellers marketplace
 * @ployComponentStatus stable
 */
export function HomeSellerSpotlight({
  title = "Shop independent sellers",
  body = "Small stores and approved suppliers, side by side in one cart. Every store has its own page, so you always know who you're buying from.",
}: {
  title?: string;
  body?: string;
}) {
  return (
    <section className="home-seller-spotlight mt-16 bg-ploy-neutral-inverse py-14 text-ploy-text-inverse md:py-20">
      <Container>
        <div className="mb-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <h2 className="font-heading typography-heading text-4xl md:text-5xl">{title}</h2>
            <p className="mt-4 text-lg text-ploy-text-inverse-secondary">{body}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/sellers" variant="white" size="lg">
              Browse all sellers
            </ButtonLink>
            <ButtonLink href="/about#sell" variant="outlineInverse" size="lg">
              Sell on NED SPEND
            </ButtonLink>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {sellers.slice(0, 4).map((seller) => (
            <SellerCard key={seller.slug} seller={seller} />
          ))}
        </div>
      </Container>
    </section>
  );
}
