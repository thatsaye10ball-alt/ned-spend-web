import { useMemo, useState } from "react";
import { departments, products, type DepartmentSlug } from "@/lib/catalog";
import { Container } from "@/components/ui/container";
import { SectionHead } from "@/components/commerce/section-head";
import { ProductGrid } from "@/components/commerce/product-grid";
import { cn } from "@/lib/utils";

type Filter = "all" | DepartmentSlug;

/**
 * @ployComponent
 * @ployComponentId home-recommended
 * @ployComponentType section
 * @ployComponentDescription "Recommended for you" dense 5-column grid of featured and staff-pick products, with department filter chips that swap the grid in place. Recommendations are editorial demo picks, not personalised.
 * @ployComponentTags homepage shelf filter
 * @ployComponentStatus stable
 */
export function HomeRecommended({ title = "Recommended for you", limit = 10 }: { title?: string; limit?: number }) {
  const [filter, setFilter] = useState<Filter>("all");

  const picks = useMemo(() => {
    const pool = products.filter((product) => product.tags.includes("featured") || product.tags.includes("staff-pick"));
    const source = filter === "all" ? pool : products.filter((product) => product.department === filter);
    return source.slice(0, limit);
  }, [filter, limit]);

  const chips: { value: Filter; label: string }[] = [
    { value: "all", label: "Top picks" },
    ...departments.map((department) => ({ value: department.slug as Filter, label: department.name })),
  ];

  return (
    <section className="home-recommended mt-16">
      <Container>
        <SectionHead title={title} note="Staff picks across the catalog. Filter by department." href="/search" linkLabel="Shop everything" />
        <div className="-mx-4 mb-6 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0">
          {chips.map((chip) => (
            <button
              key={chip.value}
              type="button"
              onClick={() => setFilter(chip.value)}
              aria-pressed={filter === chip.value}
              className={cn(
                "shrink-0 rounded-button px-4 py-2 text-sm font-semibold transition-colors",
                filter === chip.value
                  ? "bg-ploy-neutral-inverse text-ploy-text-inverse"
                  : "bg-ploy-neutral-primary-s2 hover:bg-ploy-neutral-primary-s3",
              )}
            >
              {chip.label}
            </button>
          ))}
        </div>
        <ProductGrid products={picks} columns={5} />
      </Container>
    </section>
  );
}
