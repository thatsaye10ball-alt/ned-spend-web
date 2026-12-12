// GET /api/public-config — public-safe config for the Ploy front end:
// Supabase URL + publishable (anon) key only, for customer sign-in.
// Secret/service-role/Stripe/CJ keys never leave the backend.
import { NextResponse } from "next/server";
import { supabasePublicConfigFromEnv } from "../../../lib/supabase-config";
import { corsHeaders } from "../../../lib/backend-api";
export const runtime = "nodejs"; export const dynamic = "force-dynamic";
export async function OPTIONS(req: Request) { return new NextResponse(null, { status: 204, headers: corsHeaders(req) }); }
export async function GET(req: Request) {
  const config = supabasePublicConfigFromEnv(process.env);
  if (!config) return NextResponse.json({ error: "Customer sign-in is not configured yet." }, { status: 503, headers: corsHeaders(req) });
  return NextResponse.json({ supabaseUrl: config.url, supabasePublishableKey: config.publishableKey }, { headers: corsHeaders(req) });
}
