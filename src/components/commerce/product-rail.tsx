import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Product } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import { ProductCard } from "./product-card";
import { SectionHead } from "./section-head";

export interface ProductRailProps {
  title: string;
  note?: string;
  href?: string;
  products: Product[];
  density?: "default" | "compact";
  className?: string;
}

/**
 * @ployComponent
 * @ployComponentId product-rail
 * @ployComponentType section
 * @ployComponentDescription Horizontally scrolling shelf of ProductCards with a heading, optional note and "see all" link, and previous/next arrow buttons on desktop. Swipes on touch. Used for trending, deals, best sellers, new arrivals, related and recently viewed.
 * @ployComponentTags commerce shelf carousel
 * @ployComponentStatus stable
 */
export function ProductRail({ title, note, href, products, density = "default", className }: ProductRailProps) {
  const trackRef = useRef<HTMLDivElement>(null);

  const scrollBy = (direction: 1 | -1) => {
    const track = trackRef.current;
    if (!track) return;
    track.scrollBy({ left: direction * track.clientWidth * 0.85, behavior: "smooth" });
  };

  if (products.length === 0) return null;

  return (
    <section className={cn("product-rail", className)}>
      <SectionHead
        title={title}
        note={note}
        href={href}
        actions={
          <div className="hidden gap-2 md:flex">
            <button
              type="button"
              aria-label={`Scroll ${title} back`}
              onClick={() => scrollBy(-1)}
              className="grid size-10 place-items-center rounded-full border border-ploy-border-primary bg-ploy-neutral-primary-s0 hover:bg-ploy-neutral-primary-s3"
            >
              <ChevronLeft className="size-5" />
            </button>
            <button
              type="button"
              aria-label={`Scroll ${title} forward`}
              onClick={() => scrollBy(1)}
              className="grid size-10 place-items-center rounded-full border border-ploy-border-primary bg-ploy-neutral-primary-s0 hover:bg-ploy-neutral-primary-s3"
            >
              <ChevronRight className="size-5" />
            </button>
          </div>
        }
      />
      <div
        ref={trackRef}
        className="product-rail__track -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] md:-mx-6 md:px-6 lg:mx-0 lg:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {products.map((product) => (
          <ProductCard
            key={product.slug}
            product={product}
            density={density}
            className={cn(
              "shrink-0 snap-start",
              density === "compact" ? "w-40 md:w-48 lg:w-52" : "w-44 md:w-56 lg:w-64",
            )}
          />
        ))}
      </div>
    </section>
  );
}
