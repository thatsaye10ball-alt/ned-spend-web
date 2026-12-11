import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface Crumb {
  label: string;
  href?: string;
}

/**
 * @ployComponent
 * @ployComponentId breadcrumbs
 * @ployComponentType component
 * @ployComponentDescription Small breadcrumb trail for inner store pages. Home is always first; the last crumb is plain text for the current page.
 * @ployComponentTags commerce navigation
 * @ployComponentStatus stable
 */
export function Breadcrumbs({ items, className }: { items: Crumb[]; className?: string }) {
  const trail: Crumb[] = [{ label: "Home", href: "/" }, ...items];
  return (
    <nav aria-label="Breadcrumb" className={cn("breadcrumbs text-sm text-ploy-text-secondary", className)}>
      <ol className="flex flex-wrap items-center gap-1">
        {trail.map((crumb, index) => {
          const last = index === trail.length - 1;
          return (
            <li key={`${crumb.label}-${index}`} className="flex items-center gap-1">
              {crumb.href && !last ? (
                <a href={crumb.href} className="hover:text-ploy-accent-primary hover:underline">
                  {crumb.label}
                </a>
              ) : (
                <span aria-current={last ? "page" : undefined} className={last ? "font-semibold text-ploy-text-primary" : undefined}>
                  {crumb.label}
                </span>
              )}
              {!last ? <ChevronRight className="size-3.5" aria-hidden="true" /> : null}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
