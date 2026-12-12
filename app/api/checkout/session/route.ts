// POST /api/checkout/session — create a Stripe Checkout Session (test
// mode only). Client sends slugs + quantities only; prices are
// validated server-side from the catalog. Disabled (503) unless
// STRIPE_TEST_MODE=true + sk_test_/rk_test_ key + webhook secret are present.
// No supplier order is placed here or anywhere on payment yet:
// automatic purchasing stays OFF until test orders/refunds/reconcile.
import { NextResponse } from "next/server";
import { fetchActiveProductsWithStock } from "../../../../lib/supabase";
import { mergeLiveCatalog } from "../../../../lib/live-catalog";
import { stripeConfigStatus, validateCheckoutItems, buildStripeLineItems, checkoutMetadata, checkoutOrigin, validCheckoutIdempotencyKey } from "../../../../lib/stripe-checkout";
import { getStripe } from "../../../../lib/stripe-server";
import { getSessionUserFromRequest } from "../../../../lib/supabase-server";
import { corsHeaders, ployReturnOrigin } from "../../../../lib/backend-api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function OPTIONS(req: Request) { return new NextResponse(null, { status: 204, headers: corsHeaders(req) }); }
export async function POST(req: Request) {
  const cors = corsHeaders(req);
  const status = stripeConfigStatus(process.env);
  const stripe = getStripe();
  if (!status.enabled || !stripe) {
    return NextResponse.json(
      { error: "Secure checkout is unavailable right now. Please try again shortly.", reasons: status.reasons },
      { status: 503, headers: cors },
    );
  }
  let body: { items?: unknown };
  try { body = await req.json(); } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400, headers: cors });
  }
  const rows = await fetchActiveProductsWithStock();
  if (!rows) {
    return NextResponse.json(
      { error: "Live catalog unavailable — checkout is blocked rather than charging from seed data. Nothing was charged." },
      { status: 503, headers: cors },
    );
  }
  const catalog = mergeLiveCatalog(rows).map((p) => ({
    slug: p.slug, name: p.name, priceCents: Math.round(p.price * 100),
    stockConfirmed: p.stockConfirmed === true,
    availableStock: p.stockConfirmed ? p.availableStock : 0,
  }));
  const { lines, errors } = validateCheckoutItems(body.items, catalog);
  if (errors.length) return NextResponse.json({ error: errors.join(" ") }, { status: 400, headers: cors });

  const origin = ployReturnOrigin(req) ?? checkoutOrigin(process.env, req.url);
  const user = await getSessionUserFromRequest(req).catch(() => null);
  try {
    const idempotencyKey = validCheckoutIdempotencyKey(req.headers.get("idempotency-key"));
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: buildStripeLineItems(lines),
      success_url: `${origin}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/checkout/cancel`,
      shipping_address_collection: { allowed_countries: ["US"] },
      client_reference_id: user?.id,
      customer_email: user?.email,
      metadata: checkoutMetadata(lines, user?.id),
      payment_intent_data: { metadata: checkoutMetadata(lines, user?.id) },
    }, idempotencyKey ? { idempotencyKey: `ned-checkout-${idempotencyKey}` } : undefined);
    if (!session.url) return NextResponse.json({ error: "Stripe did not return a checkout URL." }, { status: 502, headers: cors });
    return NextResponse.json({ url: session.url, sessionId: session.id, mode: "test" }, { headers: cors });
  } catch (e) {
    console.error("[NED SPEND] Stripe session create failed:", e instanceof Error ? e.message : "unknown");
    return NextResponse.json({ error: "Could not start checkout. Nothing was charged." }, { status: 502, headers: cors });
  }
}
