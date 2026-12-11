import { tagged } from "@/lib/catalog";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { StoreShell } from "@/components/layout/store-shell";
import { ProductRail } from "@/components/commerce/product-rail";

/**
 * @ployComponent
 * @ployComponentId not-found-page
 * @ployComponentType page
 * @ployComponentDescription 404 page inside the store shell: friendly message, links home, to deals and to departments, and a trending rail so the visit can continue.
 * @ployComponentTags page 404
 * @ployComponentStatus stable
 */
export function NotFoundPage() {
  return (
    <StoreShell>
      <Container className="not-found-page py-12 md:py-20">
        <div className="rounded-card bg-ploy-neutral-primary-s2 p-8 text-center md:p-16">
          <h1 className="font-heading typography-heading text-4xl md:text-6xl">We couldn't find that page</h1>
          <p className="mx-auto mt-3 max-w-md text-lg text-ploy-text-secondary">
            The link may be old or the item may have moved. Try a search above, or start from one of these.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <ButtonLink href="/" size="lg">
              Back to home
            </ButtonLink>
            <ButtonLink href="/deals" variant="deal" size="lg">
              Today's deals
            </ButtonLink>
            <ButtonLink href="/departments" variant="secondary" size="lg">
              All departments
            </ButtonLink>
          </div>
        </div>
        <ProductRail className="mt-16" title="Trending now" products={tagged("trending")} />
      </Container>
    </StoreShell>
  );
}
