import { getProduct, type Product } from "@/lib/catalog";
import { useShopHydrated, useShopStore } from "@/lib/store/shop-store";
import { ProductRail } from "./product-rail";

/**
 * @ployComponent
 * @ployComponentId recently-viewed
 * @ployComponentType component
 * @ployComponentDescription "Recently viewed" product rail read from the shopper's browser history (localStorage store). Renders nothing until the store hydrates or when the history is empty, so server HTML never shows an empty shelf. Optional `exclude` hides the product on screen.
 * @ployComponentTags commerce personalisation shelf
 * @ployComponentStatus stable
 */
export function RecentlyViewed({
  title = "Recently viewed",
  exclude,
  className,
}: {
  title?: string;
  exclude?: string;
  className?: string;
}) {
  const hydrated = useShopHydrated();
  const recent = useShopStore((state) => state.recentlyViewed);

  if (!hydrated) return null;
  const items = recent
    .filter((slug) => slug !== exclude)
    .map((slug) => getProduct(slug))
    .filter((product): product is Product => Boolean(product));
  if (items.length === 0) return null;

  return (
    <div className={className}>
      <ProductRail title={title} note="Saved in this browser only." products={items} density="compact" />
    </div>
  );
}
