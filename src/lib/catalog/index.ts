/**
 * Catalog query helpers. Pages and components read the catalog only through
 * these functions, so swapping the demo data for Supabase later means changing
 * this file alone (keep the same return shapes).
 */
import { DEPARTMENTS, PRODUCTS, SELLERS } from "./data";
import type { Department, DepartmentSlug, Product, Seller } from "./types";

export * from "./types";
export { COLLECTION_IMAGES, HERO_IMAGE, LOGO_URL } from "./data";

export const departments: Department[] = DEPARTMENTS;
export const sellers: Seller[] = SELLERS;
export const products: Product[] = PRODUCTS;

export function getDepartment(slug: string): Department | undefined {
  return DEPARTMENTS.find((department) => department.slug === slug);
}

export function getSeller(slug: string): Seller | undefined {
  return SELLERS.find((seller) => seller.slug === slug);
}

export function getProduct(slug: string): Product | undefined {
  return PRODUCTS.find((product) => product.slug === slug);
}

export function productsInDepartment(slug: DepartmentSlug): Product[] {
  return PRODUCTS.filter((product) => product.department === slug);
}

export function productsBySeller(slug: string): Product[] {
  return PRODUCTS.filter((product) => product.sellerSlug === slug);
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
  return PRODUCTS.filter((product) => savings(product) !== null).sort(
    (a, b) => (savings(b)?.percent ?? 0) - (savings(a)?.percent ?? 0),
  );
}

export function tagged(tag: Product["tags"][number]): Product[] {
  return PRODUCTS.filter((product) => product.tags.includes(tag));
}

export function newArrivals(limit = 10): Product[] {
  return [...PRODUCTS].sort((a, b) => b.listedAt.localeCompare(a.listedAt)).slice(0, limit);
}

export function relatedProducts(product: Product, limit = 8): Product[] {
  const sameDepartment = PRODUCTS.filter(
    (item) => item.department === product.department && item.slug !== product.slug,
  );
  const others = PRODUCTS.filter(
    (item) => item.department !== product.department && item.tags.includes("trending"),
  );
  return [...sameDepartment, ...others].slice(0, limit);
}

/** Simple keyword search across name, blurb, department, subcategory and seller. */
export function searchProducts(query: string): Product[] {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (terms.length === 0) return [];
  return PRODUCTS.filter((product) => {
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
