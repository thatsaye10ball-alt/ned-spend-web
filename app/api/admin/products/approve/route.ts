// POST /api/admin/products/approve — admin publish gate.
// Body {slug, priceCents?, freightCents?}. Publishes (status=active,
// supplier offer approved) ONLY with authorized image, fresh (<=24h)
// approved-supplier stock >0, known cost+freight and >=35% margin at
// the retail price. Otherwise 422 with exact blockers. No auto-publish.
import { NextResponse } from "next/server";
import { getSessionUser } from "../../../../../lib/supabase-server";
import { corsHeaders } from "../../../../../lib/backend-api";
import { serviceDb } from "../../../../../lib/stripe-order-server";
import { cjSuggestedRetailCents } from "../../../../../lib/cj-api";
export const runtime = "nodejs"; export const dynamic = "force-dynamic";
export async function OPTIONS(req: Request) { return new NextResponse(null, { status: 204, headers: corsHeaders(req) }); }
export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401, headers: corsHeaders(req) });
  if (user.role !== "admin") return NextResponse.json({ error: "Admin role required." }, { status: 403, headers: corsHeaders(req) });
  const db = serviceDb();
  if (!db) return NextResponse.json({ error: "SUPABASE_SERVICE_ROLE_KEY missing." }, { status: 503, headers: corsHeaders(req) });
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON." }, { status: 400, headers: corsHeaders(req) }); }
  const slug = typeof body.slug === "string" ? body.slug : "";
  const freightCents = typeof body.freightCents === "number" ? body.freightCents : null;
  const { data: product } = await db.from("products").select("id, slug, price_cents, status").eq("slug", slug).maybeSingle();
  if (!product) return NextResponse.json({ error: "Product not found." }, { status: 404, headers: corsHeaders(req) });
  const [{ data: images }, { data: offers }] = await Promise.all([
    db.from("product_images").select("image_url").eq("product_id", product.id),
    db.from("supplier_products").select("*").eq("product_id", product.id),
  ]);
  const offer = (offers ?? []).sort((a: any, b: any) => (b.stock_quantity ?? 0) - (a.stock_quantity ?? 0))[0];
  const blockers: string[] = [];
  if (!images?.some((i: any) => String(i.image_url).startsWith("https://"))) blockers.push("authorized https image missing");
  if (!offer) blockers.push("supplier offer missing");
  const fresh = offer?.last_synced_at && Date.now() - Date.parse(offer.last_synced_at) <= 24 * 3600_000;
  if (!fresh) blockers.push("stock sync stale/unknown (>24h)");
  if (!offer || (offer.stock_quantity ?? 0) <= 0) blockers.push("confirmed stock is zero");
  const cost = offer?.cost_cents ?? null;
  const freight = freightCents ?? (offer?.shipping_cents > 0 ? offer.shipping_cents : null);
  if (cost === null || cost <= 0) blockers.push("supplier cost unknown");
  if (freight === null) blockers.push("real-time freight quote required (never cached)");
  const suggested = cjSuggestedRetailCents(cost, freight);
  const priceCents = typeof body.priceCents === "number" ? body.priceCents
    : product.price_cents > 0 ? product.price_cents : suggested;
  if (!priceCents || (suggested !== null && priceCents < suggested))
    blockers.push(`retail price below 35% margin floor${suggested ? ` (min ${suggested} cents)` : ""}`);
  if (blockers.length) return NextResponse.json({ published: false, slug, blockers, suggestedRetailCents: suggested }, { status: 422, headers: corsHeaders(req) });
  await db.from("supplier_products").update({ is_approved: true, shipping_cents: freight }).eq("id", offer.id);
  const { error } = await db.from("products").update({ status: "active", price_cents: priceCents }).eq("id", product.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 503, headers: corsHeaders(req) });
  return NextResponse.json({ published: true, slug, priceCents }, { headers: corsHeaders(req) });
}
