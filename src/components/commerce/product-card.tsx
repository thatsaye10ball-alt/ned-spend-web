import { Heart, Plus } from "lucide-react";
import { getSeller, savings, type Product } from "@/lib/catalog";
import { addToCart, useShopHydrated, useShopStore } from "@/lib/store/shop-store";
import { cn } from "@/lib/utils";
import { DemoTag } from "./demo-tag";
import { Price } from "./price";

export interface ProductCardProps {
  product: Product;
  /** `default` for grids, `compact` for dense rails (smaller type, no blurb). */
  density?: "default" | "compact";
  className?: string;
}

/**
 * @ployComponent
 * @ployComponentId product-card
 * @ployComponentType component
 * @ployComponentDescription Marketplace product tile: square packshot with Demo tag, deal badge (genuine savings only) and save-to-wishlist heart; seller, name, price, "Availability checking" status and a quick add-to-cart button. The whole tile links to the product page. Density default | compact.
 * @ployComponentTags commerce product card
 * @ployComponentStatus stable
 */
export function ProductCard({ product, density = "default", className }: ProductCardProps) {
  const seller = getSeller(product.sellerSlug);
  const saved = savings(product);
  const hydrated = useShopHydrated();
  const isSaved = useShopStore((state) => state.saved.includes(product.slug));
  const toggleSaved = useShopStore((state) => state.toggleSaved);
  const href = `/p/${product.slug}`;

  return (
    <article className={cn("product-card group relative flex flex-col", className)}>
      <div className="product-card__media relative aspect-square overflow-hidden rounded-card bg-ploy-neutral-primary-s3">
        <a href={href} aria-label={product.name} className="block size-full">
          <img
            src={product.image}
            alt={product.name}
            loading="lazy"
            width={900}
            height={900}
            className="size-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          />
        </a>
        <div className="pointer-events-none absolute top-2.5 left-2.5 flex flex-col items-start gap-1.5">
          {saved ? (
            <span className="rounded-button bg-ploy-accent-secondary px-2.5 py-1 text-xs font-bold text-ploy-text-on-accent-secondary">
              -{saved.percent}%
            </span>
          ) : null}
          <DemoTag />
        </div>
        <button
          type="button"
          onClick={() => toggleSaved(product.slug)}
          aria-pressed={hydrated && isSaved}
          aria-label={hydrated && isSaved ? `Remove ${product.name} from saved` : `Save ${product.name}`}
          className="absolute top-2 right-2 grid size-9 place-items-center rounded-full bg-ploy-neutral-primary-s0/90 text-ploy-text-primary transition-colors hover:text-ploy-accent-secondary"
        >
          <Heart
            className={cn("size-4.5", hydrated && isSaved && "fill-ploy-accent-secondary text-ploy-accent-secondary")}
          />
        </button>
        <button
          type="button"
          onClick={() => addToCart(product.slug)}
          aria-label={`Add ${product.name} to cart`}
          className="absolute right-2 bottom-2 grid size-10 place-items-center rounded-full bg-ploy-accent-primary text-ploy-text-on-accent-primary shadow-md transition-transform duration-200 hover:scale-110 active:scale-95"
        >
          <Plus className="size-5" />
        </button>
      </div>

      <div className={cn("flex flex-1 flex-col gap-1 pt-3", density === "compact" && "gap-0.5 pt-2.5")}>
        {seller ? (
          <a
            href={`/sellers/${seller.slug}`}
            className="relative z-10 w-fit text-xs font-semibold text-ploy-accent-primary hover:underline"
          >
            {seller.name}
          </a>
        ) : null}
        <a href={href} className="product-card__title">
          <h3
            className={cn(
              "line-clamp-2 font-semibold text-ploy-text-primary group-hover:underline",
              density === "compact" ? "text-sm" : "text-base",
            )}
          >
            {product.name}
          </h3>
        </a>
        {density === "default" ? (
          <p className="line-clamp-2 text-sm text-ploy-text-secondary">{product.blurb}</p>
        ) : null}
        <Price product={product} className="mt-1" showSavings={density === "default"} />
        <p className="text-xs font-semibold text-ploy-text-secondary">Availability checking</p>
      </div>
    </article>
  );
}
