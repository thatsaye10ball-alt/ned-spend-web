import { deals, formatPrice, getSeller, savings } from "@/lib/catalog";
import { addToCart } from "@/lib/store/shop-store";
import { Button, ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { DemoTag } from "@/components/commerce/demo-tag";
import { ProductCard } from "@/components/commerce/product-card";

/**
 * @ployComponent
 * @ployComponentId home-deals
 * @ployComponentType section
 * @ployComponentDescription "Today's deals" block on a soft deal-red panel: one featured deal (largest genuine saving) as a large card with add-to-cart, beside a grid of the next four deals. No countdowns or scarcity. Props: title, note.
 * @ployComponentTags homepage deals promo
 * @ployComponentStatus stable
 */
export function HomeDeals({
  title = "Today's deals",
  note = "Savings are shown against the compare-at price — no countdowns, no fake scarcity, no invented reviews.",
}: {
  title?: string;
  note?: string;
}) {
  const [featured, ...rest] = deals();
  if (!featured) return null;
  const featuredSaving = savings(featured);
  const seller = getSeller(featured.sellerSlug);

  return (
    <section aria-labelledby="home-deals-title" className="home-deals mt-16">
      <Container>
        <div className="rounded-card bg-ploy-accent-secondary-50 p-4 md:p-8">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 id="home-deals-title" className="font-heading typography-heading text-3xl text-ploy-accent-secondary md:text-4xl">
                {title}
              </h2>
              <p className="mt-1.5 max-w-xl text-sm text-ploy-text-secondary md:text-base">{note}</p>
            </div>
            <ButtonLink href="/deals" variant="deal" size="md">
              See all deals
            </ButtonLink>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <article className="group relative overflow-hidden rounded-card bg-ploy-neutral-primary-s0 lg:col-span-4">
              <a
                href={`/p/${featured.slug}`}
                tabIndex={-1}
                aria-hidden="true"
                className="block aspect-[4/3] overflow-hidden bg-ploy-neutral-primary-s3"
              >
                <img
                  src={featured.image}
                  alt=""
                  width={900}
                  height={675}
                  loading="lazy"
                  decoding="async"
                  className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </a>
              <div className="absolute top-4 left-4 flex items-center gap-2">
                {featuredSaving ? (
                  <span className="rounded-button bg-ploy-accent-secondary px-3 py-1.5 text-sm font-bold text-ploy-text-on-accent-secondary">
                    <span className="sr-only">Featured deal: </span>Save {featuredSaving.percent}%
                  </span>
                ) : null}
                <DemoTag label="Illustration" />
              </div>
              <div className="flex flex-col gap-3 p-5 md:p-6">
                {seller ? <p className="text-sm font-semibold text-ploy-accent-primary">{seller.name}</p> : null}
                <a href={`/p/${featured.slug}`}>
                  <h3 className="font-heading typography-heading text-2xl hover:underline md:text-3xl">{featured.name}</h3>
                </a>
                <p className="text-base text-ploy-text-secondary">{featured.blurb}</p>
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-baseline gap-2">
                    <span className="font-heading text-3xl font-bold text-ploy-accent-secondary">
                      <span className="sr-only">Now </span>
                      {formatPrice(featured.price)}
                    </span>
                    {featured.compareAt ? (
                      <s className="text-lg text-ploy-text-secondary">
                        <span className="sr-only">Was </span>
                        {formatPrice(featured.compareAt)}
                      </s>
                    ) : null}
                  </div>
                  <Button onClick={() => addToCart(featured.slug)} size="lg" aria-label={`Add ${featured.name} to cart`}>
                    Add to cart
                  </Button>
                </div>
                <p className="text-xs font-semibold text-ploy-text-secondary">Availability checking</p>
              </div>
            </article>

            <div className="grid grid-cols-2 gap-x-4 gap-y-6 md:grid-cols-4 lg:col-span-8">
              {rest.slice(0, 8).map((product, index) => (
                // Phones show four deals; the full list is one tap away on /deals.
                <ProductCard key={product.slug} product={product} density="compact" className={index >= 4 ? "hidden md:flex" : undefined} />
              ))}
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
