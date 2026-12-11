import type { Product } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import { ProductCard } from "./product-card";

/**
 * @ployComponent
 * @ployComponentId product-grid
 * @ployComponentType component
 * @ployComponentDescription Dense responsive grid of ProductCards: 2 columns on phones up to 5 on wide screens (`columns` 4 caps it at four). Shows an empty message when there are no products.
 * @ployComponentTags commerce grid
 * @ployComponentStatus stable
 */
export function ProductGrid({
  products,
  columns = 5,
  emptyMessage = "No products here yet.",
  className,
}: {
  products: Product[];
  columns?: 4 | 5;
  emptyMessage?: string;
  className?: string;
}) {
  if (products.length === 0) {
    return (
      <p className="rounded-card bg-ploy-neutral-primary-s2 p-8 text-center text-ploy-text-secondary">
        {emptyMessage}
      </p>
    );
  }
  return (
    <div
      className={cn(
        "grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4",
        columns === 5 && "xl:grid-cols-5",
        className,
      )}
    >
      {products.map((product) => (
        <ProductCard key={product.slug} product={product} />
      ))}
    </div>
  );
}
