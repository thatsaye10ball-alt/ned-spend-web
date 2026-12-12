/**
 * Catalog query helpers. Pages and components read the catalog only through
 * these functions, so swapping the catalog data for Supabase later means changing
 * this file alone (keep the same return shapes).
 */
import { DEPARTMENTS, PRODUCTS, SELLERS } from "./data";
import { DRAFT_500_PRODUCTS } from "./draft-500";
import type { Department, DepartmentSlug, Product, Seller } from "./types";

export * from "./types";
export { COLLECTION_IMAGES, HERO_IMAGE } from "./data";

export const departments: Department[] = DEPARTMENTS;
export const sellers: Seller[] = SELLERS;

/**
 * Supplier candidates (500, covering the requested 400) get an
 * original per-department placeholder image — never a scraped or fake
 * product photo — until the supplier grants written photo permission.
 * Swap `image` for the authorized supplier URL and set
 * imageStatus "authorized" per product when permission lands.
 */
const PLACEHOLDER_BY_DEPARTMENT: Partial<Record<DepartmentSlug, string>> = {
  "home-kitchen": "/placeholders/home-kitchen.svg",
  "pet-supplies": "/placeholders/pet-supplies.svg",
  "car-accessories": "/placeholders/car-accessories.svg",
  clothing: "/placeholders/clothing.svg",
  accessories: "/placeholders/accessories.svg",
};

export const draftProducts: Product[] = DRAFT_500_PRODUCTS.map((product) => ({
  ...product,
  image: PLACEHOLDER_BY_DEPARTMENT[product.department] ?? "/product-photo-pending.svg",
  imageStatus: "placeholder-permission-pending",
  imageAlt: `${product.name} — supplier photo pending, authorized supplier image pending`,
  imageBlocker:
    "Written supplier photo/resale permission pending; placeholder only, do not publish with this image",
}));

export const products: Product[] = [...PRODUCTS, ...draftProducts];

export function getDepartment(slug: string): Department | undefined {
  return DEPARTMENTS.find((department) => department.slug === slug);
}

export function getSeller(slug: string): Seller | undefined {
  return SELLERS.find((seller) => seller.slug === slug);
}

export function getProduct(slug: string): Product | undefined {
  return products.find((product) => product.slug === slug);
}

export function productsInDepartment(slug: DepartmentSlug): Product[] {
  return products.filter((product) => product.department === slug);
}

export function productsBySeller(slug: string): Product[] {
  return products.filter((product) => product.sellerSlug === slug);
}

/** Savings in dollars and whole percent. Only genuine compare-at prices count. */
export function savings(product: Product): { amount: number; percent: number } | null {
  if (!product.compareAt || product.compareAt <= product.price) return null;
  const amount = product.compareAt - product.price;
  const percent = Math.round((amount / product.compareAt) * 100);
  // A saving under 1% is not shown as a deal (rule from the design brief).
  if (percent < 1) return null;
  return { amount, percent };
}

export function deals(): Product[] {
  return products.filter((product) => savings(product) !== null).sort(
    (a, b) => (savings(b)?.percent ?? 0) - (savings(a)?.percent ?? 0),
  );
}

export function tagged(tag: Product["tags"][number]): Product[] {
  return products.filter((product) => product.tags.includes(tag));
}

export function newArrivals(limit = 10): Product[] {
  return [...products].sort((a, b) => b.listedAt.localeCompare(a.listedAt)).slice(0, limit);
}

export function relatedProducts(product: Product, limit = 8): Product[] {
  const sameDepartment = products.filter(
    (item) => item.department === product.department && item.slug !== product.slug,
  );
  const others = products.filter(
    (item) => item.department !== product.department && item.tags.includes("trending"),
  );
  return [...sameDepartment, ...others].slice(0, limit);
}

/** Simple keyword search across name, blurb, department, subcategory and seller. */
export function searchProducts(query: string): Product[] {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (terms.length === 0) return [];
  return products.filter((product) => {
    const department = getDepartment(product.department)?.name ?? "";
    const seller = getSeller(product.sellerSlug)?.name ?? "";
    const haystack = [product.name, product.blurb, department, product.subcategory, seller]
      .join(" ")
      .toLowerCase();
    return terms.every((term) => haystack.includes(term));
  });
}

export function formatPrice(value: number): string {
  return value.toLocaleString("en-US", { style: "currency", currency: "USD" });
}
