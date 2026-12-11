import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * @ployComponent
 * @ployComponentId section-head
 * @ployComponentType component
 * @ployComponentDescription Shelf heading row: title, optional one-line note, optional "see all" link and right-side slot (e.g. rail arrows).
 * @ployComponentTags commerce heading
 * @ployComponentStatus stable
 */
export function SectionHead({
  title,
  note,
  href,
  linkLabel = "See all",
  actions,
  className,
  as: Heading = "h2",
}: {
  title: string;
  note?: string;
  href?: string;
  linkLabel?: string;
  actions?: ReactNode;
  className?: string;
  as?: "h1" | "h2";
}) {
  return (
    <div className={cn("mb-5 flex items-end justify-between gap-4", className)}>
      <div className="min-w-0">
        <Heading className="font-heading typography-heading text-2xl md:text-3xl">{title}</Heading>
        {note ? <p className="mt-1.5 max-w-2xl text-sm text-ploy-text-secondary md:text-base">{note}</p> : null}
      </div>
      <div className="flex shrink-0 items-center gap-3">
        {href ? (
          <a href={href} className="text-sm font-bold text-ploy-accent-primary hover:underline md:text-base">
            {linkLabel}
          </a>
        ) : null}
        {actions}
      </div>
    </div>
  );
}
