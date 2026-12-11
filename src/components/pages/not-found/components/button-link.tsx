import type { AnchorHTMLAttributes } from "react";

import { cn } from "@/lib/utils";

/**
 * Example button for the 404 page only. Do not import it anywhere else.
 * When the site needs buttons, create a base button component.
 * Use it everywhere, including this page. Then delete this file.
 */
export function ButtonLink({
  className,
  ...props
}: AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a
      className={cn(
        "inline-flex h-11 items-center justify-center rounded-button border border-ploy-button-primary-border bg-ploy-button-primary-background px-6 font-button typography-button text-base text-ploy-button-primary-text transition-colors hover:bg-ploy-button-primary-background/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ploy-accent-primary focus-visible:ring-offset-2 focus-visible:ring-offset-ploy-background-primary",
        className,
      )}
      {...props}
    />
  );
}
