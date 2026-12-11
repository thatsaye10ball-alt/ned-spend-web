import { departments as allDepartments, productsInDepartment, type Department } from "@/lib/catalog";
import { cn } from "@/lib/utils";

/**
 * @ployComponent
 * @ployComponentId department-tiles
 * @ployComponentType component
 * @ployComponentDescription Department shortcuts as image tiles with name and product count. Layout `row` is a dense one-line strip (9 across on desktop) for the homepage; `grid` is a larger 3-column directory with each department's blurb and sub-categories.
 * @ployComponentTags commerce departments navigation
 * @ployComponentStatus stable
 */
export function DepartmentTiles({
  departments = allDepartments,
  layout = "row",
  className,
}: {
  departments?: Department[];
  layout?: "row" | "grid";
  className?: string;
}) {
  if (layout === "grid") {
    return (
      <div className={cn("grid gap-5 sm:grid-cols-2 lg:grid-cols-3", className)}>
        {departments.map((department) => {
          const count = productsInDepartment(department.slug).length;
          return (
            <article key={department.slug} className="group flex flex-col overflow-hidden rounded-card bg-ploy-neutral-primary-s2">
              <a href={`/c/${department.slug}`} className="block aspect-[16/10] overflow-hidden bg-ploy-neutral-primary-s3">
                <img
                  src={department.image}
                  alt=""
                  loading="lazy"
                  className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </a>
              <div className="flex flex-1 flex-col gap-3 p-5">
                <div className="flex items-baseline justify-between gap-3">
                  <a href={`/c/${department.slug}`}>
                    <h2 className="font-heading typography-heading text-2xl group-hover:text-ploy-accent-primary">
                      {department.name}
                    </h2>
                  </a>
                  <span className="shrink-0 text-sm font-semibold text-ploy-text-secondary">
                    {count} {count === 1 ? "product" : "products"}
                  </span>
                </div>
                <p className="text-sm text-ploy-text-secondary">{department.blurb}</p>
                <ul className="mt-auto flex flex-wrap gap-2 pt-1">
                  {department.subcategories.map((sub) => (
                    <li key={sub}>
                      <a
                        href={`/c/${department.slug}?sub=${encodeURIComponent(sub)}`}
                        className="block rounded-button bg-ploy-neutral-primary-s0 px-3 py-1.5 text-xs font-semibold hover:bg-ploy-accent-primary-50 hover:text-ploy-accent-primary"
                      >
                        {sub}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          );
        })}
      </div>
    );
  }

  return (
    <div className={cn("grid grid-cols-3 gap-x-3 gap-y-6 sm:grid-cols-5 lg:grid-cols-9", className)}>
      {departments.map((department) => (
        <a key={department.slug} href={`/c/${department.slug}`} className="group flex flex-col items-center gap-2.5 text-center">
          <span className="block aspect-square w-full overflow-hidden rounded-full bg-ploy-neutral-primary-s3 ring-2 ring-transparent transition-shadow group-hover:ring-ploy-accent-primary">
            <img
              src={department.image}
              alt=""
              loading="lazy"
              className="size-full object-cover transition-transform duration-500 group-hover:scale-110"
            />
          </span>
          <span className="text-sm font-bold group-hover:text-ploy-accent-primary">{department.name}</span>
        </a>
      ))}
    </div>
  );
}
