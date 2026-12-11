import { cn } from "@/lib/utils";

/**
 * @ployComponent
 * @ployComponentId demo-tag
 * @ployComponentType component
 * @ployComponentDescription Small "Demo" label that marks prototype products, sellers and images as demonstration content. Tone `light` sits on photos, `dark` on light surfaces.
 * @ployComponentTags commerce honesty
 * @ployComponentStatus stable
 */
export function DemoTag({
  label = "Demo",
  tone = "light",
  className,
}: {
  label?: string;
  tone?: "light" | "dark";
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-button px-2 py-0.5 text-xs font-semibold",
        tone === "light"
          ? "bg-ploy-neutral-primary-s0/90 text-ploy-text-secondary"
          : "bg-ploy-neutral-primary-s4 text-ploy-text-secondary",
        className,
      )}
    >
      {label}
    </span>
  );
}
