import type { APIRoute } from "astro";
import { serverEnv, json, catalogProducts } from "@/lib/server/api";
export const prerender = false;
export const GET: APIRoute = async ({ locals }) => {
  const products = await catalogProducts(serverEnv(locals));
  if (!products) return json({ error: "Catalog unavailable." }, 503);
  return json({ source: "supabase", count: products.length, products });
};
