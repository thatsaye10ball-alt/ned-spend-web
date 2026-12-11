// NED SPEND — designed category/department artwork.
//
// Rich brand-style tiles (gradient + dot pattern + big lucide icon +
// soft rings) for departments, collections, sidebar chips and the
// category page hero. These are DESIGN visuals for navigation —
// clearly not product photography. Real product pictures come from
// authorized suppliers only and live on cards/gallery.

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

/** Big designed tile art for a department/collection card. */
export function CategoryArt({
  slug,
  className = "",
  iconSize = 56,
}: {
  slug: string;
  className?: string;
  iconSize?: number;
}) {
  const visual = categoryVisual(slug);
  const Icon = ICONS[visual.icon] ?? ShoppingBag;
  return (
    <span
      aria-hidden="true"
      className={`relative grid place-items-center overflow-hidden bg-gradient-to-br ${visual.gradient} ${className}`}
    >
      <span className="art-dots absolute inset-0 opacity-25" />
      <span className="absolute -right-6 -top-6 h-28 w-28 rounded-full bg-white/15" />
      <span className="absolute -bottom-10 -left-4 h-28 w-28 rounded-full border-[14px] border-white/10" />
      <span className="relative grid place-items-center rounded-[22%] bg-white/15 p-[0.32em] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_10px_24px_rgba(0,0,0,0.18)] ring-1 ring-white/25 backdrop-blur-[2px] transition-transform duration-300 group-hover:scale-110">
        <Icon size={iconSize} strokeWidth={1.7} />
      </span>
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
      className={`grid shrink-0 place-items-center rounded-[9px] ${visual.chip} ${visual.accent}`}
      style={{ width: size, height: size }}
    >
      <Icon size={Math.round(size * 0.58)} strokeWidth={2} />
    </span>
  );
}
