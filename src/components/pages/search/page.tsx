import { departments, products, searchProducts } from "@/lib/catalog";
import { Container } from "@/components/ui/container";
import { StoreShell } from "@/components/layout/store-shell";
import { Breadcrumbs } from "@/components/commerce/breadcrumbs";
import { CatalogBrowser, type SortKey } from "@/components/commerce/catalog-browser";

/**
 * @ployComponent
 * @ployComponentId search-page
 * @ployComponentType page
 * @ployComponentDescription Search results at /search?q=…&sort=… (server-rendered). Shows the query, result count, department suggestions when nothing matches, and the CatalogBrowser. An empty query lists every product.
 * @ployComponentTags page search listing
 * @ployComponentStatus stable
 */
export function SearchPage({ query = "", sort = "featured" }: { query?: string; sort?: SortKey }) {
  const trimmed = query.trim();
  const results = trimmed ? searchProducts(trimmed) : products;
  const heading = trimmed ? `Results for “${trimmed}”` : sort === "new" ? "New arrivals" : "Shop everything";

  return (
    <StoreShell initialQuery={trimmed}>
      <Container className="search-page py-8 md:py-10">
        <Breadcrumbs items={[{ label: trimmed ? "Search" : heading }]} />
        <h1 className="mt-5 mb-8 font-heading typography-heading text-3xl md:text-5xl">{heading}</h1>

        {results.length === 0 ? (
          <div className="rounded-card bg-ploy-neutral-primary-s2 p-8 md:p-12">
            <p className="font-heading typography-heading text-2xl">No matches for “{trimmed}”</p>
            <p className="mt-2 text-ploy-text-secondary">Check the spelling, try a shorter word, or start from a department.</p>
            <div className="mt-6 flex flex-wrap gap-2">
              {departments.map((entry) => (
                <a
                  key={entry.slug}
                  href={`/c/${entry.slug}`}
                  className="rounded-button bg-ploy-neutral-primary-s0 px-4 py-2 text-sm font-semibold hover:text-ploy-accent-primary"
                >
                  {entry.name}
                </a>
              ))}
            </div>
          </div>
        ) : (
          <CatalogBrowser products={results} initialSort={sort} />
        )}
      </Container>
    </StoreShell>
  );
}
