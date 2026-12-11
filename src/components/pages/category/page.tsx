import { departments, getDepartment, productsInDepartment, type DepartmentSlug } from "@/lib/catalog";
import { Container } from "@/components/ui/container";
import { StoreShell } from "@/components/layout/store-shell";
import { Breadcrumbs } from "@/components/commerce/breadcrumbs";
import { CatalogBrowser } from "@/components/commerce/catalog-browser";

/**
 * @ployComponent
 * @ployComponentId category-page
 * @ployComponentType page
 * @ployComponentDescription Department page at /c/{slug}: image banner with name and blurb, quick links to other departments, then the CatalogBrowser with the department's sub-category filters (?sub= and ?sort= read from the URL).
 * @ployComponentTags page category listing
 * @ployComponentStatus stable
 */
export function CategoryPage({ slug }: { slug: DepartmentSlug }) {
  const department = getDepartment(slug) ?? departments[0];
  const list = productsInDepartment(department.slug);

  return (
    <StoreShell activeTab="departments" activeDepartment={department.slug}>
      <Container className="category-page py-8 md:py-10">
        <Breadcrumbs items={[{ label: "All departments", href: "/departments" }, { label: department.name }]} />

        <header className="relative isolate mt-5 flex min-h-56 flex-col justify-end overflow-hidden rounded-card p-6 text-ploy-text-inverse md:min-h-72 md:p-10">
          <img src={department.image} alt="" className="absolute inset-0 -z-20 size-full object-cover" />
          <span className="absolute inset-0 -z-10 bg-gradient-to-r from-ploy-neutral-inverse/90 via-ploy-neutral-inverse/60 to-ploy-neutral-inverse/10" />
          <h1 className="font-heading typography-heading text-4xl md:text-6xl">{department.name}</h1>
          <p className="mt-2 max-w-xl text-base text-ploy-text-inverse-secondary md:text-lg">{department.blurb}</p>
        </header>

        <nav aria-label="Other departments" className="-mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:px-0">
          {departments
            .filter((entry) => entry.slug !== department.slug)
            .map((entry) => (
              <a
                key={entry.slug}
                href={`/c/${entry.slug}`}
                className="shrink-0 rounded-button bg-ploy-neutral-primary-s2 px-4 py-2 text-sm font-semibold hover:bg-ploy-accent-primary-50 hover:text-ploy-accent-primary"
              >
                {entry.name}
              </a>
            ))}
        </nav>

        <div className="mt-10">
          <CatalogBrowser products={list} subcategories={department.subcategories} emptyMessage={`No ${department.name.toLowerCase()} products match yet.`} />
        </div>
      </Container>
    </StoreShell>
  );
}
