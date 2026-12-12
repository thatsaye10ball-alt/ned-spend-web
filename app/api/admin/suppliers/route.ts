// GET /api/admin/suppliers — supplier API/draft-import status (admin).
// Env var names only, never values. Draft-only, auto-buy off.
import { NextResponse } from "next/server";
import { getSessionUser } from "../../../../lib/supabase-server";
import { corsHeaders } from "../../../../lib/backend-api";
import { supplierApiStatus, draftImportPlan } from "../../../../lib/supplier-apis";
import { RESEARCHED_CANDIDATES, candidatesBySupplier } from "../../../../lib/candidate-data";
export const runtime = "nodejs"; export const dynamic = "force-dynamic";
export async function OPTIONS(req: Request) { return new NextResponse(null, { status: 204, headers: corsHeaders(req) }); }
export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401, headers: corsHeaders(req) });
  if (user.role !== "admin") return NextResponse.json({ error: "Admin role required." }, { status: 403, headers: corsHeaders(req) });
  const plan = draftImportPlan(RESEARCHED_CANDIDATES);
  return NextResponse.json({ suppliers: supplierApiStatus(), candidatesBySupplier: candidatesBySupplier(),
    draftCandidates: plan.length, publishReady: 0, autoBuyAllowed: false,
    verdicts: { approve: plan.filter(p=>p.verdict==="approve").length, review: plan.filter(p=>p.verdict==="review").length, reject: plan.filter(p=>p.verdict==="reject").length } },
    { headers: corsHeaders(req) });
}
