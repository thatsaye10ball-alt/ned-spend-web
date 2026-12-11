import {
  Blocks,
  Car,
  Droplet,
  Dumbbell,
  Headphones,
  Home,
  PawPrint,
  Shirt,
  ShoppingBag,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  home: Home,
  "paw-print": PawPrint,
  car: Car,
  headphones: Headphones,
  shirt: Shirt,
  droplet: Droplet,
  dumbbell: Dumbbell,
  blocks: Blocks,
  "shopping-bag": ShoppingBag,
};

/**
 * @ployComponent
 * @ployComponentId department-icon
 * @ployComponentType component
 * @ployComponentDescription Maps a department's icon name (from the catalog) to its lucide icon.
 * @ployComponentTags commerce icon
 * @ployComponentStatus stable
 */
export function DepartmentIcon({ name, className }: { name: string; className?: string }) {
  const Icon = ICONS[name] ?? ShoppingBag;
  return <Icon className={className} aria-hidden="true" />;
}
