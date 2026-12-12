// GET /api/orders — signed-in customer's own orders (RLS + filter).
import { NextResponse } from "next/server";
import { getSessionUser } from "../../../lib/supabase-server";
import { fetchCustomerOrders } from "../../../lib/order-queries";
import { corsHeaders } from "../../../lib/backend-api";
export const runtime = "nodejs"; export const dynamic = "force-dynamic";
export async function OPTIONS(req: Request) { return new NextResponse(null, { status: 204, headers: corsHeaders(req) }); }
export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401, headers: corsHeaders(req) });
  const orders = await fetchCustomerOrders(user.id);
  if (orders === null) return NextResponse.json({ error: "Orders unavailable." }, { status: 503, headers: corsHeaders(req) });
  return NextResponse.json({ count: orders.length, orders }, { headers: corsHeaders(req) });
}
