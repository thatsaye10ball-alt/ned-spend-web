import { tagged } from "@/lib/catalog";
import { Container } from "@/components/ui/container";
import { ProductRail } from "@/components/commerce/product-rail";

/**
 * @ployComponent
 * @ployComponentId home-trending
 * @ployComponentType section
 * @ployComponentDescription "Trending now" product rail from catalog products tagged trending (demo curation, not sales data).
 * @ployComponentTags homepage shelf
 * @ployComponentStatus stable
 */
export function HomeTrending({
  title = "Trending now",
  note = "Picks our team is watching this week.",
}: {
  title?: string;
  note?: string;
}) {
  return (
    <Container className="home-trending mt-16">
      <ProductRail title={title} note={note} href="/search?sort=trending" products={tagged("trending")} />
    </Container>
  );
}
