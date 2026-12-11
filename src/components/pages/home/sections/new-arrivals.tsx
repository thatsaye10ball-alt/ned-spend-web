import { newArrivals } from "@/lib/catalog";
import { Container } from "@/components/ui/container";
import { ProductRail } from "@/components/commerce/product-rail";

/**
 * @ployComponent
 * @ployComponentId home-new-arrivals
 * @ployComponentType section
 * @ployComponentDescription "New arrivals" product rail, newest listings first (by listedAt), linking to search sorted by newest.
 * @ployComponentTags homepage shelf
 * @ployComponentStatus stable
 */
export function HomeNewArrivals({ title = "New arrivals", limit = 10 }: { title?: string; limit?: number }) {
  return (
    <Container className="home-new-arrivals mt-16">
      <ProductRail
        title={title}
        note="Fresh listings from sellers across the store."
        href="/search?sort=new"
        products={newArrivals(limit)}
      />
    </Container>
  );
}
