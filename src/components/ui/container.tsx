import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

/**
 * @ployComponent
 * @ployComponentId container
 * @ployComponentType component
 * @ployComponentDescription Page-width wrapper (max 1440px) with responsive side padding, used by every NED SPEND section.
 * @ployComponentTags ui layout
 * @ployComponentStatus stable
 */
export function Container({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("mx-auto w-full max-w-screen-2xl px-4 md:px-6 lg:px-8", className)} {...props} />;
}
