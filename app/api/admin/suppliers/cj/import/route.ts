// POST /api/admin/suppliers/cj/import — admin CJ draft import.
// Body {pids:[...], dryRun?:boolean}. Dry-run is DEFAULT and writes
// nothing. Live draft write needs CJ_API_KEY + service role and creates
// products as status=draft + supplier_products is_approved=false +
// authorized CJ images. Publish is a separate admin approve step.
import { NextResponse } from "next/server";
import { getSessionUser } from "../../../../../../lib/supabase-server";
import { corsHeaders } from "../../../../../../lib/backend-api";
import { CjApiClient, cjConfigured, cjSuggestedRetailCents } from "../../../../../../lib/cj-api";
import { serviceDb } from "../../../../../../lib/stripe-order-server";
export const runtime = "nodejs"; export const dynamic = "force-dynamic";
export async function OPTIONS(req: Request) { return new NextResponse(null, { status: 204, headers: corsHeaders(req) }); }
const slugify = (s: string, pid: string) =>
  `${s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "cj-product"}-${pid.slice(-6).toLowerCase()}`;
export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401, headers: corsHeaders(req) });
  if (user.role !== "admin") return NextResponse.json({ error: "Admin role required." }, { status: 403, headers: corsHeaders(req) });
  if (!cjConfigured()) return NextResponse.json({ error: "CJ_API_KEY not configured in backend env." }, { status: 503, headers: corsHeaders(req) });
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON." }, { status: 400, headers: corsHeaders(req) }); }
  const pids = Array.isArray(body.pids) ? body.pids.filter((p): p is string => typeof p === "string" && p.length > 0).slice(0, 20) : [];
  if (!pids.length) return NextResponse.json({ error: "pids required (max 20)." }, { status: 400, headers: corsHeaders(req) });
  const dryRun = body.dryRun !== false;
  const cj = CjApiClient.fromEnv()!;
  const drafts = [];
  for (const pid of pids) {
    const product = await cj.product(pid);
    const inv = await cj.inventory(pid);
    drafts.push({ ...product, usStock: inv.usStock, stockState: inv.stockState,
      suggestedRetailCents: null, // needs real-time freight per destination; never cached
      slug: slugify(product.name, pid) });
  }
  if (dryRun) return NextResponse.json({ dryRun: true, written: 0, drafts }, { headers: corsHeaders(req) });
  const db = serviceDb();
  if (!db) return NextResponse.json({ error: "SUPABASE_SERVICE_ROLE_KEY missing; draft write blocked." }, { status: 503, headers: corsHeaders(req) });
  const { data: supplier } = await db.from("suppliers").select("id").eq("name", "CJdropshipping").maybeSingle();
  if (!supplier) return NextResponse.json({ error: "CJdropshipping supplier row missing in Supabase." }, { status: 503, headers: corsHeaders(req) });
  let written = 0;
  for (const d of drafts) {
    const { data: prod, error } = await db.from("products").upsert({
      supplier_id: supplier.id, sku: d.sku, name: d.name, slug: d.slug,
      description: d.description, price_cents: cjSuggestedRetailCents(d.costCents, null) ?? 0,
      status: "draft",
    }, { onConflict: "slug" }).select("id").single();
    if (error || !prod) continue;
    await db.from("product_images").delete().eq("product_id", prod.id);
    if (d.imageUrls.length) await db.from("product_images").insert(
      d.imageUrls.map((image_url, i) => ({ product_id: prod.id, image_url, alt_text: d.name, sort_order: i })));
    await db.from("supplier_products").upsert({
      product_id: prod.id, supplier_id: supplier.id,
      supplier_product_id: d.pid, supplier_sku: d.sku ?? d.pid,
      cost_cents: d.costCents ?? 0, shipping_cents: 0,
      stock_quantity: d.usStock, last_synced_at: new Date().toISOString(),
      sync_status: d.usStock > 0 ? "ok" : "stale", is_approved: false,
    }, { onConflict: "product_id,supplier_id,supplier_sku" });
    written++;
  }
  return NextResponse.json({ dryRun: false, written, drafts }, { headers: corsHeaders(req) });
}
