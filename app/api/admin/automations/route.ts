// GET /api/admin/automations — registry + safeguard status (admin).
// POST {event} — dry-run plan only; executes nothing, spends nothing.
import { NextResponse } from "next/server";
import { getSessionUser } from "../../../../lib/supabase-server";
import { automationStatus, autoBuyAllowed, planAutomation } from "../../../../lib/automations";
import { corsHeaders } from "../../../../lib/backend-api";
export const runtime = "nodejs"; export const dynamic = "force-dynamic";
export async function OPTIONS(req: Request) { return new NextResponse(null, { status: 204, headers: corsHeaders(req) }); }
async function requireAdmin(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401, headers: corsHeaders(req) });
  if (user.role !== "admin") return NextResponse.json({ error: "Admin role required." }, { status: 403, headers: corsHeaders(req) });
  return null;
}
export async function GET(req: Request) {
  const denied = await requireAdmin(req); if (denied) return denied;
  return NextResponse.json({ autoBuyAllowed: autoBuyAllowed(), automations: automationStatus() }, { headers: corsHeaders(req) });
}
export async function POST(req: Request) {
  const denied = await requireAdmin(req); if (denied) return denied;
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON." }, { status: 400, headers: corsHeaders(req) }); }
  const event = typeof body.event === "string" ? body.event : "";
  return NextResponse.json({ event, dryRun: true, plan: planAutomation(event) }, { headers: corsHeaders(req) });
}
