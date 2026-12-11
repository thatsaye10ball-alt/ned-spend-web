import { getSeller, productsBySeller, type Product } from "@/lib/catalog";
import { addToCart } from "@/lib/store/shop-store";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { SectionHead } from "@/components/commerce/section-head";
import { Price } from "@/components/commerce/price";

/**
 * @ployComponent
 * @ployComponentId home-best-sellers
 * @ployComponentType section
 * @ployComponentDescription "Best sellers" block: wide horizontal product cards (image, seller, name, blurb, price, add to cart) in a 3-column grid on a light panel. Defaults to the NED SPEND Essentials kits. The note states these are demo picks, not sales rankings, and must stay until real order data exists.
 * @ployComponentTags homepage shelf
 * @ployComponentStatus stable
 */
export function HomeBestSellers({
  title = "Best sellers",
  note = "Demo picks from NED SPEND Essentials. Real rankings arrive once real orders do.",
  items,
}: {
  title?: string;
  note?: string;
  items?: Product[];
}) {
  const list = items ?? productsBySeller("ned-spend-essentials").slice(0, 6);

  return (
    <section className="home-best-sellers mt-16">
      <Container>
        <div className="rounded-card bg-ploy-neutral-primary-s2 p-4 md:p-8">
          <SectionHead title={title} note={note} href="/sellers/ned-spend-essentials" linkLabel="Visit the store" />
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {list.map((product) => {
              const seller = getSeller(product.sellerSlug);
              return (
                <article
                  key={product.slug}
                  className="group flex gap-4 rounded-card bg-ploy-neutral-primary-s0 p-3 transition-shadow hover:shadow-lg"
                >
                  <a href={`/p/${product.slug}`} className="block aspect-square w-32 shrink-0 overflow-hidden rounded-xl bg-ploy-neutral-primary-s3 sm:w-36">
                    <img
                      src={product.image}
                      alt={product.name}
                      loading="lazy"
                      className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </a>
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5 py-1">
                    {seller ? <p className="text-xs font-semibold text-ploy-accent-primary">{seller.name}</p> : null}
                    <a href={`/p/${product.slug}`} className="text-base leading-snug font-bold hover:underline">
                      {product.name}
                    </a>
                    <p className="line-clamp-2 text-sm text-ploy-text-secondary">{product.blurb}</p>
                    <div className="mt-auto flex items-center justify-between gap-2 pt-1">
                      <Price product={product} />
                      <Button size="sm" onClick={() => addToCart(product.slug)}>
                        Add
                      </Button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </Container>
    </section>
  );
}
