// POST /api/admin/refunds — admin-only TEST refund path.
// Disabled unless Stripe test mode is configured (live keys refused in
// lib/stripe-checkout.ts). Requires signed-in admin role + explicit
// adminApproved:true + verified captured/refunded amounts supplied by
// the admin reconciliation step. No automatic refunds anywhere.
import { NextResponse } from "next/server";
import { getSessionUser } from "../../../../lib/supabase-server";
import { createTestRefund } from "../../../../lib/stripe-server";
import { stripeTestEnabled } from "../../../../lib/stripe-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  if (user.role !== "admin") return NextResponse.json({ error: "Admin role required." }, { status: 403 });
  if (!stripeTestEnabled()) {
    return NextResponse.json({ error: "Stripe test mode not configured; refund refused." }, { status: 503 });
  }
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }
  try {
    const refund = await createTestRefund({
      paymentIntentId: typeof body.paymentIntentId === "string" ? body.paymentIntentId : "",
      amountCents: typeof body.amountCents === "number" ? body.amountCents : NaN,
      capturedCents: typeof body.capturedCents === "number" ? body.capturedCents : NaN,
      alreadyRefundedCents: typeof body.alreadyRefundedCents === "number" ? body.alreadyRefundedCents : NaN,
      adminApproved: body.adminApproved === true,
      paymentVerified: body.paymentVerified === true,
    });
    return NextResponse.json({ refundId: refund.id, status: refund.status, mode: "test" });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Refund refused." },
      { status: 400 },
    );
  }
}
