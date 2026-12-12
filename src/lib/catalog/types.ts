/**
 * Catalog types for the NED SPEND marketplace prototype.
 *
 * These shapes are written to map 1:1 onto future Supabase tables
 * (`departments`, `sellers`, `products`) so the demo data in `./data.ts`
 * can be swapped for real queries without touching page components.
 * Column names in Supabase would be the snake_case form of each field.
 *
 * Honesty rules from the owner's design brief (keep these):
 * - No ratings, reviews, sales counts, scarcity or countdowns.
 * - Stock shows "Availability checking" until supplier stock is confirmed.
 * - Deals only show a genuine compare-at price.
 * - Everything in this prototype is demo content and is labelled as such.
 */

export type DepartmentSlug =
  | "home-kitchen"
  | "pet-supplies"
  | "car-accessories"
  | "electronics"
  | "clothing"
  | "beauty"
  | "sports-fitness"
  | "toys-games"
  | "accessories";

export interface Department {
  slug: DepartmentSlug;
  name: string;
  /** One-line description for directory cards and category heroes. */
  blurb: string;
  /** Sub-categories used in the mega menu and as filters on the category page. */
  subcategories: string[];
  /** Hero / tile image (public Asset URL). */
  image: string;
  /** Lucide icon name rendered by the department icon map. */
  icon: string;
}

export interface Seller {
  slug: string;
  name: string;
  tagline: string;
  about: string;
  departments: DepartmentSlug[];
  /** First-party store run by NED SPEND itself. */
  firstParty?: boolean;
  /** Cover image (public Asset URL). */
  cover: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  department: DepartmentSlug;
  subcategory: string;
  sellerSlug: string;
  /** Retail price in US dollars. */
  price: number;
  /** Genuine compare-at price. Only set when it is higher than `price`. */
  compareAt?: number;
  image: string;
  /** Authorized supplier photo, or an honest placeholder until permission lands. */
  imageStatus?: "authorized" | "placeholder-permission-pending";
  imageAlt?: string;
  /** Named blocker while imageStatus is placeholder-permission-pending. */
  imageBlocker?: string;
  blurb: string;
  /** Short product facts shown on the detail page. */
  details: string[];
  /** Items in the box (bundles and kits). */
  includes?: string[];
  /** Demo merchandising flags. Not based on sales data. */
  tags: Array<"trending" | "featured" | "new" | "staff-pick">;
  /** Date the product was listed, ISO. Used for "New arrivals" ordering. */
  listedAt: string;
  /** Real supplier candidate held in draft until photo/resale permission + admin approval. */
  draftCandidate?: boolean;
}
