// GET /api/admin/overview — admin-role counts for the Ploy/admin front.
// RLS decides what rows are visible; non-admins get 403 before any query.
import { NextResponse } from "next/server";
import { getSessionUser, createSupabaseServerClient } from "../../../../lib/supabase-server";
import { CONNECTIONS } from "../../../../lib/connections";
import { corsHeaders } from "../../../../lib/backend-api";
export const runtime = "nodejs"; export const dynamic = "force-dynamic";
export async function OPTIONS(req: Request) { return new NextResponse(null, { status: 204, headers: corsHeaders(req) }); }
export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401, headers: corsHeaders(req) });
  if (user.role !== "admin") return NextResponse.json({ error: "Admin role required." }, { status: 403, headers: corsHeaders(req) });
  const supabase = createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ error: "Database unavailable." }, { status: 503, headers: corsHeaders(req) });
  const count = async (table: string, col = "id") => {
    const { count: n, error } = await supabase.from(table).select(col, { count: "exact", head: true });
    return error ? null : n ?? 0;
  };
  const [products, orders, returnsPending, shipments] = await Promise.all([
    count("products"), count("orders"), count("returns"), count("shipments"),
  ]);
  return NextResponse.json({
    counts: { products, orders, returns: returnsPending, shipments },
    connections: CONNECTIONS,
  }, { headers: corsHeaders(req) });
}
