// GET /api/health — connection status, no secret values.
import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "../../../lib/supabase";
import { stripeTestEnabled } from "../../../lib/stripe-server";
import { corsHeaders } from "../../../lib/backend-api";
export const runtime = "nodejs"; export const dynamic = "force-dynamic";
export async function OPTIONS(req: Request) { return new NextResponse(null, { status: 204, headers: corsHeaders(req) }); }
export async function GET(req: Request) {
  return NextResponse.json({
    ok: true, front: "ploy", backend: "ned-spend-web",
    supabaseConfigured: isSupabaseConfigured,
    stripeTestCheckout: stripeTestEnabled(),
    livePayments: false,
    endpoints: ["/api/catalog", "/api/checkout/session", "/api/orders", "/api/orders/[id]", "/api/returns", "/api/admin/overview", "/api/admin/automations", "/api/admin/suppliers", "/api/admin/refunds", "/api/stripe/webhook"],
  }, { headers: corsHeaders(req) });
}
