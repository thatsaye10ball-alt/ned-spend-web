import { useEffect, useMemo, useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { departments, getDepartment, getSeller, savings, type DepartmentSlug, type Product } from "@/lib/catalog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ProductGrid } from "./product-grid";

export type SortKey = "featured" | "trending" | "new" | "price-asc" | "price-desc" | "savings";

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "featured", label: "Featured" },
  { value: "trending", label: "Trending" },
  { value: "new", label: "Newest" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "savings", label: "Biggest savings" },
];

const PRICE_BANDS = [
  { value: "u25", label: "Under $25", test: (price: number) => price < 25 },
  { value: "25-50", label: "$25 to $50", test: (price: number) => price >= 25 && price <= 50 },
  { value: "50-100", label: "$50 to $100", test: (price: number) => price > 50 && price <= 100 },
  { value: "o100", label: "Over $100", test: (price: number) => price > 100 },
] as const;

type PriceBand = (typeof PRICE_BANDS)[number]["value"];

function sortProducts(list: Product[], sort: SortKey): Product[] {
  const copy = [...list];
  switch (sort) {
    case "trending":
      return copy.sort((a, b) => Number(b.tags.includes("trending")) - Number(a.tags.includes("trending")));
    case "new":
      return copy.sort((a, b) => b.listedAt.localeCompare(a.listedAt));
    case "price-asc":
      return copy.sort((a, b) => a.price - b.price);
    case "price-desc":
      return copy.sort((a, b) => b.price - a.price);
    case "savings":
      return copy.sort((a, b) => (savings(b)?.percent ?? 0) - (savings(a)?.percent ?? 0));
    default:
      return copy;
  }
}

function isSortKey(value: string | null): value is SortKey {
  return SORT_OPTIONS.some((option) => option.value === value);
}

export interface CatalogBrowserProps {
  products: Product[];
  /** Sub-category chips (category pages). Omit to filter by department instead. */
  subcategories?: string[];
  initialSort?: SortKey;
  /** Read `sub`, `sort` and `sale` from the URL on load and keep them in sync. */
  syncWithUrl?: boolean;
  showSellerFilter?: boolean;
  emptyMessage?: string;
  columns?: 4 | 5;
}

/**
 * @ployComponent
 * @ployComponentId catalog-browser
 * @ployComponentType component
 * @ployComponentDescription Product listing with a filter sidebar (sub-category or department, price band, seller, on-sale toggle), a sort menu (featured, trending, newest, price, savings), a result count and the product grid. On phones the filters open in a sheet. With syncWithUrl it reads and writes ?sub, ?sort and ?sale so links like /c/pet-supplies?sub=Beds or /search?sort=new land pre-filtered. Used by category, search, deals and seller pages.
 * @ployComponentTags commerce listing filter sort
 * @ployComponentStatus stable
 */
export function CatalogBrowser({
  products,
  subcategories,
  initialSort = "featured",
  syncWithUrl = true,
  showSellerFilter = true,
  emptyMessage = "Nothing matches these filters yet. Try clearing one.",
  columns = 4,
}: CatalogBrowserProps) {
  const [sort, setSort] = useState<SortKey>(() => {
    if (!syncWithUrl || typeof window === "undefined") return initialSort;
    const urlSort = new URLSearchParams(window.location.search).get("sort");
    return isSortKey(urlSort) ? urlSort : initialSort;
  });
  const [sub, setSub] = useState<string | null>(() => {
    if (!syncWithUrl || typeof window === "undefined") return null;
    const urlSub = new URLSearchParams(window.location.search).get("sub");
    return urlSub && subcategories?.includes(urlSub) ? urlSub : null;
  });
  const [department, setDepartment] = useState<DepartmentSlug | null>(null);
  const [band, setBand] = useState<PriceBand | null>(null);
  const [seller, setSeller] = useState<string | null>(null);
  const [onSale, setOnSale] = useState(
    () => syncWithUrl && typeof window !== "undefined" && new URLSearchParams(window.location.search).get("sale") === "1",
  );
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [shown, setShown] = useState(24);

  // Write shareable filters back to the URL without a reload.
  useEffect(() => {
    if (!syncWithUrl) return;
    const url = new URL(window.location.href);
    const set = (key: string, value: string | null) =>
      value ? url.searchParams.set(key, value) : url.searchParams.delete(key);
    set("sort", sort === initialSort ? null : sort);
    set("sub", sub);
    set("sale", onSale ? "1" : null);
    window.history.replaceState(null, "", url);
  }, [sort, sub, onSale, syncWithUrl, initialSort]);

  const departmentOptions = useMemo(
    () => departments.filter((entry) => products.some((product) => product.department === entry.slug)),
    [products],
  );
  const sellerOptions = useMemo(() => {
    const slugs = Array.from(new Set(products.map((product) => product.sellerSlug)));
    return slugs.map((slug) => getSeller(slug)).filter((entry) => entry !== undefined);
  }, [products]);

  const visible = useMemo(() => {
    const bandTest = PRICE_BANDS.find((entry) => entry.value === band)?.test;
    const filtered = products.filter(
      (product) =>
        (!sub || product.subcategory === sub) &&
        (!department || product.department === department) &&
        (!seller || product.sellerSlug === seller) &&
        (!onSale || savings(product) !== null) &&
        (!bandTest || bandTest(product.price)),
    );
    return sortProducts(filtered, sort);
  }, [products, sub, department, seller, onSale, band, sort]);

  const filterKey = [sub, department, band, seller, onSale, sort, products.length].join("|");
  const [lastFilterKey, setLastFilterKey] = useState(filterKey);
  if (filterKey !== lastFilterKey) { setLastFilterKey(filterKey); setShown(24); }
  const activeCount = [sub, department, band, seller, onSale ? "sale" : null].filter(Boolean).length;
  const clearAll = () => {
    setSub(null);
    setDepartment(null);
    setBand(null);
    setSeller(null);
    setOnSale(false);
  };

  const chip = (active: boolean) =>
    cn(
      "rounded-button px-3.5 py-2 text-left text-sm font-semibold transition-colors",
      active ? "bg-ploy-neutral-inverse text-ploy-text-inverse" : "bg-ploy-neutral-primary-s2 hover:bg-ploy-neutral-primary-s3",
    );

  const filters = (
    <div className="flex flex-col gap-7">
      {subcategories?.length ? (
        <fieldset>
          <legend className="mb-3 text-base font-bold">Category</legend>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={chip(sub === null)} onClick={() => setSub(null)}>
              All
            </button>
            {subcategories.map((entry) => (
              <button key={entry} type="button" className={chip(sub === entry)} onClick={() => setSub(entry)} aria-pressed={sub === entry}>
                {entry}
              </button>
            ))}
          </div>
        </fieldset>
      ) : departmentOptions.length > 1 ? (
        <fieldset>
          <legend className="mb-3 text-base font-bold">Department</legend>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={chip(department === null)} onClick={() => setDepartment(null)}>
              All
            </button>
            {departmentOptions.map((entry) => (
              <button
                key={entry.slug}
                type="button"
                className={chip(department === entry.slug)}
                onClick={() => setDepartment(entry.slug)}
                aria-pressed={department === entry.slug}
              >
                {entry.name}
              </button>
            ))}
          </div>
        </fieldset>
      ) : null}

      <fieldset>
        <legend className="mb-3 text-base font-bold">Price</legend>
        <div className="flex flex-wrap gap-2">
          {PRICE_BANDS.map((entry) => (
            <button
              key={entry.value}
              type="button"
              className={chip(band === entry.value)}
              onClick={() => setBand(band === entry.value ? null : entry.value)}
              aria-pressed={band === entry.value}
            >
              {entry.label}
            </button>
          ))}
        </div>
      </fieldset>

      <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl bg-ploy-accent-secondary-50 px-4 py-3">
        <span>
          <span className="block text-base font-bold text-ploy-accent-secondary">On sale</span>
          <span className="block text-xs text-ploy-text-secondary">Only items below their compare-at price</span>
        </span>
        <input
          type="checkbox"
          checked={onSale}
          onChange={(event) => setOnSale(event.target.checked)}
          className="size-5 accent-ploy-accent-secondary"
        />
      </label>

      {showSellerFilter && sellerOptions.length > 1 ? (
        <fieldset>
          <legend className="mb-3 text-base font-bold">Seller</legend>
          <div className="flex flex-col gap-1">
            {sellerOptions.map((entry) => (
              <label key={entry.slug} className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 text-sm hover:bg-ploy-neutral-primary-s2">
                <input
                  type="radio"
                  name="seller"
                  checked={seller === entry.slug}
                  onChange={() => setSeller(entry.slug)}
                  className="size-4 accent-ploy-accent-primary"
                />
                {entry.name}
              </label>
            ))}
            {seller ? (
              <button type="button" onClick={() => setSeller(null)} className="mt-1 self-start px-2 text-sm font-semibold text-ploy-accent-primary hover:underline">
                Any seller
              </button>
            ) : null}
          </div>
        </fieldset>
      ) : null}

      {activeCount > 0 ? (
        <Button variant="secondary" size="sm" onClick={clearAll} className="self-start">
          Clear filters
        </Button>
      ) : null}
    </div>
  );

  return (
    <div className="catalog-browser grid gap-8 lg:grid-cols-[17rem_1fr]">
      <aside className="catalog-browser__filters hidden lg:block">
        <div className="sticky top-36">{filters}</div>
      </aside>

      <div className="min-w-0">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ploy-text-secondary">
            <span className="font-bold text-ploy-text-primary">{visible.length}</span> {visible.length === 1 ? "result" : "results"}
            {sub ? ` in ${sub}` : department ? ` in ${getDepartment(department)?.name}` : ""}
          </p>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" className="lg:hidden" onClick={() => setFiltersOpen(true)}>
              <SlidersHorizontal />
              Filters{activeCount ? ` (${activeCount})` : ""}
            </Button>
            <label className="flex items-center gap-2 text-sm">
              <span className="hidden text-ploy-text-secondary sm:inline">Sort by</span>
              <select
                value={sort}
                onChange={(event) => setSort(event.target.value as SortKey)}
                className="h-9 rounded-button border border-ploy-input-border bg-ploy-neutral-primary-s0 px-3 text-sm font-semibold"
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
        <ProductGrid products={visible.slice(0, shown)} columns={columns} emptyMessage={emptyMessage} />
        {shown < visible.length ? (
          <div className="mt-8 text-center">
            <Button variant="secondary" size="lg" onClick={() => setShown((n) => n + 24)}>
              Show more ({visible.length - shown} remaining)
            </Button>
          </div>
        ) : null}
      </div>

      {filtersOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Filters">
          <button type="button" aria-label="Close filters" className="absolute inset-0 bg-ploy-neutral-inverse/50" onClick={() => setFiltersOpen(false)} />
          <div className="absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-card bg-ploy-background-primary p-5 pb-8">
            <div className="mb-5 flex items-center justify-between">
              <p className="font-heading typography-heading text-2xl">Filters</p>
              <button type="button" aria-label="Close" onClick={() => setFiltersOpen(false)} className="grid size-10 place-items-center rounded-full bg-ploy-neutral-primary-s2">
                <X className="size-5" />
              </button>
            </div>
            {filters}
            <Button block size="lg" className="mt-6" onClick={() => setFiltersOpen(false)}>
              Show {visible.length} {visible.length === 1 ? "result" : "results"}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
