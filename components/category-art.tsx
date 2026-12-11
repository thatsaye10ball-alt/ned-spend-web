// NED SPEND — category artwork.
//
// Retail-style category tiles: a studio illustration of the
// department's product type on a light backdrop (components/
// product-art.tsx), like the "Shop by Category" tiles in the
// reference template. Design visuals for navigation — clearly not
// product photography. Small sidebar/pill chips keep a lucide icon.

import {
  Car,
  Dumbbell,
  Headphones,
  Lamp,
  PawPrint,
  Puzzle,
  Shirt,
  ShoppingBag,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { categoryVisual } from "../lib/category-visuals";
import { ProductArt } from "./product-art";

const ICONS: Record<string, LucideIcon> = {
  Car,
  Dumbbell,
  Headphones,
  Lamp,
  PawPrint,
  Puzzle,
  Shirt,
  ShoppingBag,
  Sparkles,
};

/** Designed tile art for a department/collection card. */
export function CategoryArt({
  slug,
  className = "",
}: {
  slug: string;
  className?: string;
  /** Kept for call-site compatibility; illustration scales itself. */
  iconSize?: number;
}) {
  return (
    <span aria-hidden="true" className={`relative block overflow-hidden ${className}`}>
      <ProductArt
        category={slug}
        className="h-full w-full transition-transform duration-500 group-hover:scale-[1.06]"
      />
    </span>
  );
}

/** Small icon chip for sidebar rows and pills. */
export function CategoryChip({ slug, size = 30 }: { slug: string; size?: number }) {
  const visual = categoryVisual(slug);
  const Icon = ICONS[visual.icon] ?? ShoppingBag;
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-[8px] ${visual.chip} ${visual.accent}`}
      style={{ width: size, height: size }}
    >
      <Icon size={Math.round(size * 0.58)} strokeWidth={2} />
    </span>
  );
}
