// POST /api/returns — signed-in customer opens a return request on
// their own order. Status is always pending_review; no refund is
// executed here (admin review + /api/admin/refunds, test mode).
import { NextResponse } from "next/server";
import { getSessionUserFromRequest, supabaseClientForRequest } from "../../../lib/supabase-server";
import { validateReturnRequest } from "../../../lib/returns";
import { corsHeaders } from "../../../lib/backend-api";
export const runtime = "nodejs"; export const dynamic = "force-dynamic";
export async function OPTIONS(req: Request) { return new NextResponse(null, { status: 204, headers: corsHeaders(req) }); }
export async function POST(req: Request) {
  const user = await getSessionUserFromRequest(req);
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401, headers: corsHeaders(req) });
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON." }, { status: 400, headers: corsHeaders(req) }); }
  const input = {
    orderId: typeof body.orderId === "string" ? body.orderId : "",
    orderItemId: typeof body.orderItemId === "string" ? body.orderItemId : null,
    reason: typeof body.reason === "string" ? body.reason : "",
    reasonDetail: typeof body.reasonDetail === "string" ? body.reasonDetail : "",
  };
  const problems = validateReturnRequest(input);
  if (problems.length) return NextResponse.json({ error: problems.join(" ") }, { status: 400, headers: corsHeaders(req) });
  const supabase = supabaseClientForRequest(req);
  if (!supabase) return NextResponse.json({ error: "Returns unavailable." }, { status: 503, headers: corsHeaders(req) });
  const { data: order } = await supabase.from("orders").select("id")
    .eq("id", input.orderId).eq("customer_user_id", user.id).maybeSingle();
  if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404, headers: corsHeaders(req) });
  const { data, error } = await supabase.from("returns").insert({
    order_id: input.orderId, order_item_id: input.orderItemId,
    customer_user_id: user.id, reason: input.reason,
    reason_detail: input.reasonDetail.trim() || null, status: "pending_review",
  }).select("id, status, requested_at").single();
  if (error) return NextResponse.json({ error: "Return could not be filed." }, { status: 503, headers: corsHeaders(req) });
  return NextResponse.json({ return: data }, { status: 201, headers: corsHeaders(req) });
}
