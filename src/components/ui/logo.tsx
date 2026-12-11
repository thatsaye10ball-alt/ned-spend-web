import { LOGO_URL } from "@/lib/catalog";
import { cn } from "@/lib/utils";

/**
 * @ployComponent
 * @ployComponentId logo
 * @ployComponentType component
 * @ployComponentDescription NED SPEND lockup: the blue teddy-bear mark (on a white tile so it also works on navy) plus the NEDSPEND wordmark with "SPEND" in brand blue and an optional tagline. Tone light (on white) or dark (on navy). Links home.
 * @ployComponentTags brand logo
 * @ployComponentStatus stable
 */
export function Logo({
  tone = "light",
  showTagline = true,
  size = "md",
  className,
}: {
  tone?: "light" | "dark";
  showTagline?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const mark = size === "lg" ? "size-14" : size === "sm" ? "size-9" : "size-11";
  return (
    <a href="/" aria-label="NED SPEND home" className={cn("logo flex shrink-0 items-center gap-2.5", className)}>
      <span className={cn("grid place-items-center overflow-hidden rounded-xl bg-ploy-neutral-primary-s0", mark)}>
        <img src={LOGO_URL} alt="" width={56} height={56} className="size-full scale-125 object-contain" />
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-heading font-extrabold tracking-tight",
            size === "lg" ? "text-3xl" : size === "sm" ? "text-lg" : "text-2xl",
            tone === "light" ? "text-ploy-text-primary" : "text-ploy-text-inverse",
          )}
        >
          NED
          <span className={tone === "light" ? "text-ploy-accent-primary" : "text-ploy-accent-primary-300"}>SPEND</span>
        </span>
        {showTagline ? (
          <span
            className={cn(
              "mt-1 text-xs font-semibold",
              tone === "light" ? "text-ploy-text-secondary" : "text-ploy-text-inverse-secondary",
            )}
          >
            Shop more. Spend less.
          </span>
        ) : null}
      </span>
    </a>
  );
}
