// GET /api/catalog — public catalog for the Ploy front end.
// Retail data only: no supplier costs/names/margins. Unconfirmed
// stock is "availability: checking", never a fake count.
import { NextResponse } from "next/server";
import { fetchActiveProductsWithStock } from "../../../lib/supabase";
import { mergeLiveCatalog } from "../../../lib/live-catalog";
import { corsHeaders, toPublicProduct } from "../../../lib/backend-api";
export const runtime = "nodejs"; export const dynamic = "force-dynamic";
export async function OPTIONS(req: Request) { return new NextResponse(null, { status: 204, headers: corsHeaders(req) }); }
export async function GET(req: Request) {
  const rows = await fetchActiveProductsWithStock();
  const products = mergeLiveCatalog(rows).map(toPublicProduct);
  return NextResponse.json(
    { source: rows ? "supabase" : "seed_fallback", count: products.length, products },
    { headers: corsHeaders(req) },
  );
}
