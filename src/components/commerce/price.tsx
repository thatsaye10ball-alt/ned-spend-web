import { formatPrice, savings, type Product } from "@/lib/catalog";
import { cn } from "@/lib/utils";

/**
 * @ployComponent
 * @ployComponentId price
 * @ployComponentType component
 * @ployComponentDescription Product price with genuine compare-at strike-through and savings line. Deal prices render in deal red; size sm (cards) or lg (product page).
 * @ployComponentTags commerce price
 * @ployComponentStatus stable
 */
export function Price({
  product,
  size = "sm",
  showSavings = true,
  className,
}: {
  product: Product;
  size?: "sm" | "lg";
  showSavings?: boolean;
  className?: string;
}) {
  const saved = savings(product);
  return (
    <div className={cn("flex flex-col gap-0.5", className)}>
      <div className="flex flex-wrap items-baseline gap-x-2">
        <span
          className={cn(
            "font-heading font-bold tracking-tight",
            size === "lg" ? "text-4xl" : "text-xl",
            saved ? "text-ploy-accent-secondary" : "text-ploy-text-primary",
          )}
        >
          <span className="sr-only">{saved ? "Now " : "Price "}</span>
          {formatPrice(product.price)}
        </span>
        {saved && product.compareAt ? (
          <s className={cn("text-ploy-text-secondary", size === "lg" ? "text-lg" : "text-sm")}>
            <span className="sr-only">Was </span>
            {formatPrice(product.compareAt)}
          </s>
        ) : null}
      </div>
      {saved && showSavings ? (
        <span className={cn("font-semibold text-ploy-accent-tertiary", size === "lg" ? "text-base" : "text-xs")}>
          Save {formatPrice(saved.amount)} ({saved.percent}% off)
        </span>
      ) : null}
    </div>
  );
}
