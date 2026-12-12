// GET /api/admin/suppliers — supplier API/draft-import status (admin).
// Env var names only, never values. Draft-only, auto-buy off.
import { NextResponse } from "next/server";
import { getSessionUser } from "../../../../lib/supabase-server";
import { corsHeaders } from "../../../../lib/backend-api";
import { supplierApiStatus, draftImportPlan } from "../../../../lib/supplier-apis";
import { REAL_CANDIDATES_120, real120Summary } from "../../../../lib/real-candidates-120";
export const runtime = "nodejs"; export const dynamic = "force-dynamic";
export async function OPTIONS(req: Request) { return new NextResponse(null, { status: 204, headers: corsHeaders(req) }); }
export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401, headers: corsHeaders(req) });
  if (user.role !== "admin") return NextResponse.json({ error: "Admin role required." }, { status: 403, headers: corsHeaders(req) });
  const plan = draftImportPlan(REAL_CANDIDATES_120); const summary = real120Summary();
  return NextResponse.json({ suppliers: supplierApiStatus(), candidatesBySupplier: summary.bySupplier, realCandidates120: summary,
    draftCandidates: plan.length, publishReady: 0, autoBuyAllowed: false,
    verdicts: { approve: plan.filter(p=>p.verdict==="approve").length, review: plan.filter(p=>p.verdict==="review").length, reject: plan.filter(p=>p.verdict==="reject").length } },
    { headers: corsHeaders(req) });
}
