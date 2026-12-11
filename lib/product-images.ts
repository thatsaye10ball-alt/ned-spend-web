// NED SPEND — authorized product image normalization.
//
// Rows come from public.product_images, which RLS exposes only for
// active products. A row's presence is the authorization record: only
// supplier photos with commercial permission belong in that table.
// This module never invents a photo — invalid/empty rows are dropped
// and callers fall back to the labelled department illustration.

export interface ProductImageRow {
  image_url?: string | null;
  alt_text?: string | null;
  sort_order?: number | null;
}

export interface ProductImage {
  src: string;
  alt: string;
}

/** Accept site-relative paths and https URLs only (no http, data:, javascript:). */
export function isUsableProductImageUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const src = value.trim();
  if (!src) return false;
  if (src.startsWith("/") && !src.startsWith("//")) return true;
  try {
    return new URL(src).protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Sort by sort_order (stable for ties), drop unusable URLs, dedupe by
 * URL, and fill missing alt text from the product name.
 */
export function normalizeProductImages(
  rows: readonly ProductImageRow[] | null | undefined,
  productName: string,
): ProductImage[] {
  const seen = new Set<string>();
  return (rows ?? [])
    .map((row, index) => ({ row, index }))
    .sort((a, b) => {
      const orderA = Number.isFinite(a.row.sort_order) ? (a.row.sort_order as number) : 0;
      const orderB = Number.isFinite(b.row.sort_order) ? (b.row.sort_order as number) : 0;
      return orderA - orderB || a.index - b.index;
    })
    .flatMap(({ row }) => {
      if (!isUsableProductImageUrl(row.image_url)) return [];
      const src = (row.image_url as string).trim();
      if (seen.has(src)) return [];
      seen.add(src);
      const alt = row.alt_text?.trim();
      return [{ src, alt: alt || productName }];
    });
}
