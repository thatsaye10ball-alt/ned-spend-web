import "server-only";
// NED SPEND — Stripe webhook order creation (test mode, service role).
// Creates the order + items + payment/order events + awaiting-approval
// shipment exactly once per Checkout Session. Never places a supplier
// order, never auto-buys, never refunds. Requires migration 0011 and
// SUPABASE_SERVICE_ROLE_KEY (server-only); without them the webhook
// answers 503/500 so Stripe retries instead of losing a paid order.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { reconcileCheckoutSession, orderNumberForSession } from "./order-reconciliation";

export function serviceDb(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}
export const orderCreationConfigured = () => serviceDb() !== null;

type Obj = Record<string, any>;

export async function createOrderFromCheckoutSession(
  session: Obj, eventId: string,
): Promise<{ orderId: string; duplicate: boolean; reconciled: boolean }> {
  const db = serviceDb();
  if (!db) throw new Error("order_creation_unavailable: SUPABASE_SERVICE_ROLE_KEY missing");
  const rec = reconcileCheckoutSession(session);
  const { data: existing } = await db.from("orders").select("id")
    .eq("stripe_checkout_session_id", session.id).maybeSingle();
  if (existing) return { orderId: existing.id, duplicate: true, reconciled: rec.ok };

  const slugs = rec.items.map((i) => i.slug);
  const { data: products, error: pErr } = slugs.length
    ? await db.from("products").select("id, slug, price_cents").in("slug", slugs)
    : { data: [], error: null };
  if (pErr) throw new Error(`order product lookup failed: ${pErr.message}`);
  const bySlug = new Map((products ?? []).map((p: Obj) => [p.slug, p]));
  const missing = slugs.filter((s) => !bySlug.has(s));
  const reconciled = rec.ok && missing.length === 0;

  const ship = session.shipping_details ?? session.collected_information?.shipping_details ?? {};
  const addr = ship.address ?? {};
  const md = session.metadata ?? {};
  const customerUserId = typeof md.customer_user_id === "string" &&
    /^[0-9a-f-]{36}$/i.test(md.customer_user_id) ? md.customer_user_id : null;
  const { data: order, error: oErr } = await db.from("orders").insert({
    customer_user_id: customerUserId,
    customer_email: session.customer_details?.email ?? session.customer_email ?? null,
    order_number: orderNumberForSession(String(session.id)),
    status: reconciled ? "paid_awaiting_fulfillment_approval" : "payment_review",
    currency: "USD",
    subtotal_cents: rec.subtotalCents ?? 0,
    shipping_cents: rec.shippingCents ?? 0,
    tax_cents: rec.taxCents ?? 0,
    total_cents: rec.totalCents ?? session.amount_total ?? 0,
    stripe_checkout_session_id: session.id,
    stripe_payment_intent_id: typeof session.payment_intent === "string" ? session.payment_intent : null,
    payment_status: reconciled ? "paid" : "review",
    fulfillment_status: reconciled ? "awaiting_admin_approval" : "exception",
    shipping_name: ship.name ?? null,
    shipping_address_line1: addr.line1 ?? null,
    shipping_address_line2: addr.line2 ?? null,
    shipping_city: addr.city ?? null,
    shipping_state: addr.state ?? null,
    shipping_postal_code: addr.postal_code ?? null,
    shipping_country: addr.country ?? "US",
  }).select("id").single();
  if (oErr) {
    if (oErr.code === "23505") {
      const { data: dup } = await db.from("orders").select("id")
        .eq("stripe_checkout_session_id", session.id).maybeSingle();
      if (dup) return { orderId: dup.id, duplicate: true, reconciled };
    }
    throw new Error(`order insert failed (migration 0011 applied?): ${oErr.message}`);
  }
  const itemRows = rec.items.filter((i) => bySlug.has(i.slug)).map((i) => ({
    order_id: order.id, product_id: bySlug.get(i.slug)!.id,
    quantity: i.quantity, unit_price_cents: bySlug.get(i.slug)!.price_cents,
  }));
  if (itemRows.length) {
    const { error } = await db.from("order_items").insert(itemRows);
    if (error) throw new Error(`order items insert failed: ${error.message}`);
  }
  await db.from("payment_events").insert({
    order_id: order.id, provider: "stripe", provider_event_id: eventId,
    event_type: "payment_succeeded", amount_cents: session.amount_total ?? rec.totalCents ?? 0,
    currency: "USD",
    payload: { session_id: session.id, payment_intent: session.payment_intent ?? null,
      reconciled, errors: [...rec.errors, ...missing.map((s) => `unknown slug ${s}`)] },
  });
  await db.from("order_events").insert([
    { order_id: order.id, event_type: "order_placed", message: "Stripe test checkout completed." },
    { order_id: order.id, event_type: "payment_confirmed",
      message: reconciled ? "Payment verified; awaiting admin fulfillment approval. No supplier order placed."
        : "Payment received but reconciliation needs manual review. No supplier order placed." },
  ]);
  await db.from("shipments").insert({
    order_id: order.id, status: "awaiting_fulfillment",
  });
  return { orderId: order.id, duplicate: false, reconciled };
}

/** Refund/failed/expired reconciliation against an existing order. */
export async function reconcileStripeSideEvent(event: Obj): Promise<{ matched: boolean }> {
  const db = serviceDb();
  if (!db) throw new Error("order_creation_unavailable: SUPABASE_SERVICE_ROLE_KEY missing");
  const o = event.data?.object ?? {};
  const pi = typeof o.payment_intent === "string" ? o.payment_intent
    : event.type.startsWith("payment_intent.") ? o.id : null;
  const sessionId = event.type.startsWith("checkout.session.") ? o.id : null;
  let q = db.from("orders").select("id, total_cents, refunded_cents");
  q = sessionId ? q.eq("stripe_checkout_session_id", sessionId) : q.eq("stripe_payment_intent_id", pi ?? "");
  const { data: order } = await q.maybeSingle();
  if (!order) return { matched: false };
  if (event.type === "charge.refunded") {
    const refunded = Number(o.amount_refunded ?? 0);
    const full = refunded >= (order.total_cents ?? 0) && refunded > 0;
    await db.from("orders").update({
      refunded_cents: refunded,
      payment_status: full ? "refunded" : "partially_refunded",
      status: full ? "refunded" : "partially_refunded",
      updated_at: new Date().toISOString(),
    }).eq("id", order.id);
    await db.from("payment_events").insert({
      order_id: order.id, provider: "stripe", provider_event_id: event.id,
      event_type: "refund_issued", amount_cents: refunded, currency: "USD",
      payload: { charge_id: o.id ?? null, payment_intent: pi },
    });
    await db.from("order_events").insert({
      order_id: order.id, event_type: "refunded",
      message: full ? "Full refund recorded from Stripe." : "Partial refund recorded from Stripe.",
    });
  } else if (event.type.endsWith("payment_failed") || event.type === "checkout.session.expired") {
    await db.from("orders").update({
      payment_status: event.type === "checkout.session.expired" ? "expired" : "failed",
      status: "payment_failed", updated_at: new Date().toISOString(),
    }).eq("id", order.id);
    await db.from("order_events").insert({
      order_id: order.id, event_type: "payment_failed",
      message: "Stripe reported payment failed/expired. No supplier order placed.",
    });
  } else if (event.type === "payment_intent.succeeded") {
    await db.from("orders").update({ payment_status: "paid", updated_at: new Date().toISOString() })
      .eq("id", order.id);
  }
  return { matched: true };
}
