// NED SPEND — Supabase client helper.
//
// The site MUST build and run with no Supabase project connected: when
// NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY are absent
// (no .env.local yet), `supabase` is null and callers fall back to the seed
// catalog in lib/seed-catalog.ts. Nothing here ever needs a secret key —
// the publishable key is safe to ship in the browser; never put a
// service-role key in a NEXT_PUBLIC_ variable or commit .env.local.

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { ProductImageRow } from "./product-images";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabasePublishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabasePublishableKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl as string, supabasePublishableKey as string)
  : null;

export interface LiveProductRow {
  id: string;
  name: string;
  slug: string;
  price_cents: number;
  compare_at_price_cents: number | null;
  description?: string | null;
  categories?: { name: string } | null;
  /** Authorized photos from public.product_images (active products only, via RLS). */
  product_images?: ProductImageRow[] | null;
  /** Units available across eligible suppliers (from product_availability). */
  available_stock?: number;
}

/**
 * Fetch active products from Supabase. Returns null when Supabase is not
 * configured, when the query fails, or when the table is empty — in all
 * those cases the caller keeps showing the seed catalog.
 */
export async function fetchActiveProducts(): Promise<LiveProductRow[] | null> {
  if (!supabase) return null;
  // Join authorized product_images so cards/search/gallery can show
  // real supplier photos. RLS already limits images to active
  // products. If the embed ever fails, retry without it rather than
  // dropping the whole live catalog to seed.
  let { data, error } = await supabase
    .from("products")
    .select(
      "id, name, slug, price_cents, compare_at_price_cents, description, categories(name), product_images(image_url, alt_text, sort_order)",
    )
    .eq("status", "active")
    .order("sort_order", { foreignTable: "product_images", ascending: true });
  if (error) {
    console.warn("[NED SPEND] Supabase products+images fetch failed, retrying without images:", error.message);
    const fallback = await supabase
      .from("products")
      .select("id, name, slug, price_cents, compare_at_price_cents, description, categories(name)")
      .eq("status", "active");
    data = fallback.data as typeof data;
    error = fallback.error;
  }
  if (error) {
    console.warn("[NED SPEND] Supabase products fetch failed, using seed catalog:", error.message);
    return null;
  }
  if (!data || data.length === 0) return null;
  return data as unknown as LiveProductRow[];
}

/**
 * Same as fetchActiveProducts, but also merges in available stock from
 * the public product_availability view, so stock badges and stock-based
 * sorting are correct on the first render. This is the fetch the server
 * components use: the page is rendered with the final catalog instead
 * of rendering seed products and swapping them in after mount (which
 * flickered — products, badges and sort order visibly changed).
 * Returns null on any failure, same as fetchActiveProducts.
 */
export async function fetchActiveProductsWithStock(): Promise<LiveProductRow[] | null> {
  const rows = await fetchActiveProducts();
  if (!rows || !supabase) return rows;
  const { data, error } = await supabase
    .from("product_availability")
    .select("product_id, available_stock");
  if (error || !data) {
    console.warn("[NED SPEND] Availability fetch failed, using products without stock:", error?.message);
    return rows;
  }
  const stockById = new Map<string, number>(
    (data as { product_id: string; available_stock: number }[]).map((r) => [r.product_id, r.available_stock]),
  );
  return rows.map((r) => ({ ...r, available_stock: stockById.get(r.id) }));
}
