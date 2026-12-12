// GET /api/orders/[id] — own order detail + package tracking timeline.
import { NextResponse } from "next/server";
import { getSessionUserFromRequest, supabaseClientForRequest } from "../../../../lib/supabase-server";
import { fetchOrderDetail } from "../../../../lib/order-queries";
import { corsHeaders, trackingSummary } from "../../../../lib/backend-api";
import { safeTrackingUrl } from "../../../../lib/tracking";
export const runtime = "nodejs"; export const dynamic = "force-dynamic";
export async function OPTIONS(req: Request) { return new NextResponse(null, { status: 204, headers: corsHeaders(req) }); }
export async function GET(req: Request, { params }: { params: { id: string } }) {
  const user = await getSessionUserFromRequest(req);
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401, headers: corsHeaders(req) });
  const detail = await fetchOrderDetail(user.id, params.id, supabaseClientForRequest(req));
  if (!detail) return NextResponse.json({ error: "Order not found." }, { status: 404, headers: corsHeaders(req) });
  const shipments = detail.shipments.map((s) => ({ ...s, tracking_url: safeTrackingUrl(s.tracking_url) }));
  return NextResponse.json({ ...detail, shipments, tracking: trackingSummary(shipments) }, { headers: corsHeaders(req) });
}
