// NED SPEND — designed category visuals (pure data, no DOM).
//
// Each department gets a rich brand-style tile: a gradient, an accent
// and a lucide icon name (rendered by components/category-art.tsx).
// These are DESIGN visuals for navigation/collections — clearly not
// product photography. Real product pictures come from authorized
// suppliers only and slot into cards/gallery, never into these tiles.

export interface CategoryVisual {
  /** lucide-react icon export name. */
  icon: string;
  /** Tailwind gradient classes for the tile background. */
  gradient: string;
  /** Accent text/chip colour. */
  accent: string;
  /** Soft chip background. */
  chip: string;
}

const VISUALS: Record<string, CategoryVisual> = {
  "electronics-accessories": {
    icon: "Headphones",
    gradient: "from-[#247DE8] via-[#1a5fb8] to-[#0b3d7a]",
    accent: "text-[#0b4cb8]",
    chip: "bg-[#eaf2ff]",
  },
  "home-kitchen": {
    icon: "Lamp",
    gradient: "from-[#7c5cd6] via-[#5b43b8] to-[#3d2b85]",
    accent: "text-[#5b43b8]",
    chip: "bg-[#f0edff]",
  },
  clothing: {
    icon: "Shirt",
    gradient: "from-[#f97316] via-[#ea580c] to-[#9a3412]",
    accent: "text-[#c2410c]",
    chip: "bg-[#fff0e8]",
  },
  accessories: {
    icon: "ShoppingBag",
    gradient: "from-[#0f766e] via-[#0d9488] to-[#134e4a]",
    accent: "text-[#0f766e]",
    chip: "bg-[#e6f4f1]",
  },
  "fashion-accessories": {
    icon: "Shirt",
    gradient: "from-[#f97316] via-[#ea580c] to-[#9a3412]",
    accent: "text-[#c2410c]",
    chip: "bg-[#fff0e8]",
  },
  "beauty-personal-care": {
    icon: "Sparkles",
    gradient: "from-[#ec4899] via-[#db2777] to-[#9d174d]",
    accent: "text-[#be185d]",
    chip: "bg-[#fff0f5]",
  },
  "sports-fitness": {
    icon: "Dumbbell",
    gradient: "from-[#10b981] via-[#059669] to-[#065f46]",
    accent: "text-[#047857]",
    chip: "bg-[#e9f8f2]",
  },
  "toys-games": {
    icon: "Puzzle",
    gradient: "from-[#f59e0b] via-[#d97706] to-[#92400e]",
    accent: "text-[#b45309]",
    chip: "bg-[#fff7e6]",
  },
  "car-accessories": {
    icon: "Car",
    gradient: "from-[#0ea5e9] via-[#247DE8] to-[#1459b8]",
    accent: "text-[#0369a1]",
    chip: "bg-[#eaf2ff]",
  },
  "pet-supplies": {
    icon: "PawPrint",
    gradient: "from-[#d97706] via-[#b45309] to-[#78350f]",
    accent: "text-[#92400e]",
    chip: "bg-[#f7f0e7]",
  },
};

export const DEFAULT_CATEGORY_VISUAL: CategoryVisual = {
  icon: "ShoppingBag",
  gradient: "from-[#247DE8] via-[#1a5fb8] to-[#1459b8]",
  accent: "text-[#0b4cb8]",
  chip: "bg-[#eaf2ff]",
};

/** Visual for a category slug; unknown slugs get the brand default. */
export function categoryVisual(slug: string): CategoryVisual {
  return VISUALS[slug] ?? DEFAULT_CATEGORY_VISUAL;
}

/** Every slug with a designed tile (the 9 departments + legacy alias). */
export function designedCategorySlugs(): string[] {
  return Object.keys(VISUALS).filter((s) => s !== "fashion-accessories");
}
