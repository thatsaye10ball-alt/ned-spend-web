// NED SPEND APIs INSIDE Ploy (Astro SSR / Cloudflare Workers).
// One website/app: Ploy. No external backend pages or URLs.
// Secrets come from Ploy env (Secrets) server-side only, names only here:
// SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SUPABASE_SERVICE_ROLE_KEY,
// STRIPE_TEST_MODE, STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, CJ_API_KEY,
// PRINTFUL_API_TOKEN. Non-secret config: AUTO_BUY_ENABLED, CJ_LOGISTIC_NAME,
// CJ_FROM_COUNTRY_CODE (default US).
// Test mode only: live Stripe keys/events are refused in this build, and
// live auto-buy is refused too. Gated every-order auto-fulfillment: when
// AUTO_BUY_ENABLED=true, a paid+reconciled Stripe test order automatically
// places one supplier order per supplier (CJ sandbox isSandbox=1, Printful
// draft confirm=0 — no real charge/fulfillment in test mode). Any gate
// failure records an exception for admin retry; it never guesses. Refunds
// are never automatic.
// Cash-flow rule (2026-12-17): NED SPEND never uses personal money or a
// personal card to fund a supplier order. Live supplier orders require
// settled available business funds covering supplier cost+shipping plus a
// refund reserve, or written supplier credit terms. Otherwise the paid
// order queues as an exception — it is never silently charged personally.
// Test mode is exempt only because CJ sandbox / Printful draft charge $0.

export type Env = Record<string, string | undefined>;
// Astro 6 / Cloudflare: bindings come from cloudflare:workers, and
// locals.runtime throws. Dynamic import keeps node tests working.
let cfEnv: Env = {};
try { cfEnv = ((await import("cloudflare:workers")) as { env?: Env }).env ?? {}; } catch { cfEnv = {}; }
export function serverEnv(locals: unknown): Env {
  let runtime: Env = {};
  try { runtime = (locals as { runtime?: { env?: Env } } | null)?.runtime?.env ?? {}; } catch { runtime = {}; }
  const meta = (import.meta as unknown as { env?: Env }).env ?? {};
  return { ...meta, ...runtime, ...cfEnv };
}
export const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Obj = Record<string, any>;
const obj = (v: unknown): Obj => (v && typeof v === "object" && !Array.isArray(v) ? (v as Obj) : {});
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const arr = (v: unknown): any[] => (Array.isArray(v) ? v : []);
const str = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v.trim() : null);
const num = (v: unknown): number | null => {
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
  return Number.isFinite(n) ? n : null;
};
const cents = (v: unknown): number | null => { const n = num(v); return n === null || n < 0 ? null : Math.round(n * 100); };

export function stripeStatus(env: Env) {
  const reasons: string[] = [];
  if (env.STRIPE_TEST_MODE !== "true") reasons.push("STRIPE_TEST_MODE is not true");
  const key = env.STRIPE_SECRET_KEY ?? "";
  if (!key) reasons.push("STRIPE_SECRET_KEY missing");
  else if (key.startsWith("sk_live_") || key.startsWith("rk_live_")) reasons.push("live key refused: test mode only");
  else if (!key.startsWith("sk_test_") && !key.startsWith("rk_test_")) reasons.push("STRIPE_SECRET_KEY is not a test key");
  const wh = env.STRIPE_WEBHOOK_SECRET ?? "";
  if (!wh.startsWith("whsec_")) reasons.push("STRIPE_WEBHOOK_SECRET missing/malformed");
  return { enabled: reasons.length === 0, reasons };
}
export const supabaseConfigured = (env: Env) => Boolean(env.SUPABASE_URL && env.SUPABASE_PUBLISHABLE_KEY);
export const serviceConfigured = (env: Env) => Boolean(env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY);
export const cjConfigured = (env: Env) => Boolean(env.CJ_API_KEY?.trim());
export const printfulConfigured = (env: Env) => Boolean(env.PRINTFUL_API_TOKEN?.trim());
export const koleConfigured = (env: Env) => Boolean(env.KOLE_FEED_URL?.trim() || env.KOLE_API_KEY?.trim());
export const eproloConfigured = (env: Env) => Boolean(env.EPROLO_API_KEY?.trim());

/** Supabase PostgREST. key = publishable (RLS) or service-role (server only). */
async function db(env: Env, path: string, init: { method?: string; body?: unknown; key?: string; token?: string; prefer?: string } = {}) {
  const key = init.key ?? env.SUPABASE_PUBLISHABLE_KEY ?? "";
  const res = await fetch(`${(env.SUPABASE_URL ?? "").replace(/\/$/, "")}/rest/v1/${path}`, {
    method: init.method ?? "GET",
    headers: {
      apikey: key,
      Authorization: `Bearer ${init.token ?? key}`,
      "Content-Type": "application/json",
      ...(init.prefer ? { Prefer: init.prefer } : {}),
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  const data = await res.json().catch(() => null);
  return { ok: res.ok, status: res.status, data };
}
const service = (env: Env, path: string, init: Parameters<typeof db>[2] = {}) =>
  db(env, path, { ...init, key: env.SUPABASE_SERVICE_ROLE_KEY });

export interface SessionUser { id: string; email?: string; role: string; token: string }
export async function sessionUser(env: Env, req: Request): Promise<SessionUser | null> {
  const m = (req.headers.get("authorization") ?? "").match(/^Bearer\s+(.+)$/i);
  if (!m || !supabaseConfigured(env)) return null;
  const token = m[1].trim();
  const res = await fetch(`${env.SUPABASE_URL!.replace(/\/$/, "")}/auth/v1/user`, {
    headers: { apikey: env.SUPABASE_PUBLISHABLE_KEY!, Authorization: `Bearer ${token}` },
  });
  if (!res.ok) return null;
  const user = obj(await res.json().catch(() => ({})));
  if (!user.id) return null;
  const prof = serviceConfigured(env) ? await service(env, `profiles?select=role&id=eq.${user.id}`) : await db(env, `profiles?select=role&id=eq.${user.id}`, { token });
  const role = str(arr(prof.data)[0]?.role) ?? "customer";
  return { id: String(user.id), email: str(user.email) ?? undefined, role, token };
}
async function requireAdmin(env: Env, req: Request) {
  const user = await sessionUser(env, req);
  if (!user) return { error: json({ error: "Sign in required." }, 401) };
  if (user.role !== "admin") return { error: json({ error: "Admin role required." }, 403) };
  return { user };
}

// ---------- Catalog ----------
export async function catalogProducts(env: Env) {
  if (!supabaseConfigured(env)) return null;
  const q = "products?select=id,name,slug,price_cents,compare_at_price_cents,description,categories(name),product_images(image_url,alt_text,sort_order)&status=eq.active";
  const res = await db(env, q);
  if (!res.ok || !Array.isArray(res.data)) return null;
  const avail = await db(env, "product_availability?select=product_id,available_stock");
  const stock = new Map<string, number>(arr(avail.data).map((r) => [r.product_id, r.available_stock]));
  return arr(res.data).map((r) => {
    const availableStock = stock.get(r.id);
    const confirmed = availableStock !== undefined && availableStock > 0;
    const images = arr(r.product_images)
      .filter((i) => str(i.image_url)?.startsWith("https://"))
      .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
    return {
      id: r.id, slug: r.slug, name: r.name, category: r.categories?.name ?? "Home & Kitchen",
      priceCents: r.price_cents, compareAtCents: r.compare_at_price_cents ?? r.price_cents,
      blurb: r.description ?? "", images: images.map((i) => i.image_url),
      imageAltTexts: images.map((i) => i.alt_text ?? r.name),
      availability: confirmed ? "confirmed" : "checking",
      availableStock: confirmed ? availableStock : null, stockConfirmed: confirmed,
    };
  });
}

// ---------- Pricing (35% floor, same defaults as before) ----------
export function suggestedRetailCents(costCents: number | null, freightCents: number | null): number | null {
  if (costCents === null || freightCents === null) return null;
  const total = costCents + freightCents;
  const kept = 1 - 0.029 - 0.02 - 0.05;
  const raw = Math.max(Math.ceil((total + 500) / kept), Math.ceil(total / (kept - 0.35)));
  return Math.ceil((raw + 1) / 100) * 100 - 1; // round up to .99
}

// ---------- Stripe checkout ----------
const FLAT_SHIPPING_CENTS = 599;
export async function createCheckout(env: Env, req: Request) {
  const status = stripeStatus(env);
  if (!status.enabled) return json({ error: "Secure checkout is unavailable right now. Nothing was charged.", reasons: status.reasons }, 503);
  const body = obj(await req.json().catch(() => null));
  const products = await catalogProducts(env);
  if (!products) return json({ error: "Catalog unavailable — checkout blocked. Nothing was charged." }, 503);
  const bySlug = new Map(products.map((p) => [p.slug, p]));
  const merged = new Map<string, number>();
  for (const raw of arr(body.items)) {
    const slug = str(obj(raw).slug) ?? "";
    const qty = num(obj(raw).quantity);
    if (!bySlug.has(slug)) return json({ error: `Unknown product: ${slug}` }, 400);
    if (!qty || !Number.isInteger(qty) || qty < 1 || qty > 99) return json({ error: `Invalid quantity for ${slug}.` }, 400);
    merged.set(slug, Math.min(99, (merged.get(slug) ?? 0) + qty));
  }
  if (!merged.size) return json({ error: "Cart is empty." }, 400);
  const lines = [...merged.entries()].map(([slug, quantity]) => ({ product: bySlug.get(slug)!, quantity }));
  for (const { product, quantity } of lines) {
    if (!product.stockConfirmed || !product.availableStock)
      return json({ error: `Availability for ${product.name} is not confirmed yet — checkout is blocked until stock is confirmed.` }, 400);
    if (quantity > product.availableStock)
      return json({ error: `Only ${product.availableStock} confirmed in stock for ${product.name}.` }, 400);
  }
  const subtotal = lines.reduce((s, l) => s + l.product.priceCents * l.quantity, 0);
  const total = subtotal + FLAT_SHIPPING_CENTS;
  const user = await sessionUser(env, req).catch(() => null);
  const origin = new URL(req.url).origin; // Ploy origin — return to Ploy pages
  const form = new URLSearchParams();
  form.set("mode", "payment");
  lines.forEach((l, i) => {
    form.set(`line_items[${i}][price_data][currency]`, "usd");
    form.set(`line_items[${i}][price_data][product_data][name]`, l.product.name);
    form.set(`line_items[${i}][price_data][unit_amount]`, String(l.product.priceCents));
    form.set(`line_items[${i}][quantity]`, String(l.quantity));
  });
  const shipIdx = lines.length;
  form.set(`line_items[${shipIdx}][price_data][currency]`, "usd");
  form.set(`line_items[${shipIdx}][price_data][product_data][name]`, "Shipping");
  form.set(`line_items[${shipIdx}][price_data][unit_amount]`, String(FLAT_SHIPPING_CENTS));
  form.set(`line_items[${shipIdx}][quantity]`, "1");
  form.set("success_url", `${origin}/checkout/success?session_id={CHECKOUT_SESSION_ID}`);
  form.set("cancel_url", `${origin}/checkout/cancel`);
  form.set("shipping_address_collection[allowed_countries][0]", "US");
  if (user?.id) form.set("client_reference_id", user.id);
  if (user?.email) form.set("customer_email", user.email);
  const metadata: Record<string, string> = {
    source: "ned-spend-ploy", mode: "test",
    items: lines.map((l) => `${l.product.slug}x${l.quantity}`).join(",").slice(0, 490),
    subtotal_cents: String(subtotal), shipping_cents: String(FLAT_SHIPPING_CENTS),
    shipping_status: "flat_estimate_not_carrier_quote", tax_cents: "0",
    tax_status: "not_configured_test_only", total_cents: String(total),
    ...(user?.id ? { customer_user_id: user.id } : {}),
  };
  for (const [k, v] of Object.entries(metadata)) {
    form.set(`metadata[${k}]`, v);
    form.set(`payment_intent_data[metadata][${k}]`, v);
  }
  const idem = req.headers.get("idempotency-key");
  const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`,
      "Content-Type": "application/x-www-form-urlencoded",
      ...(idem && /^[A-Za-z0-9][A-Za-z0-9._:-]{15,127}$/.test(idem) ? { "Idempotency-Key": `ned-checkout-${idem}` } : {}),
    },
    body: form,
  });
  const session = obj(await res.json().catch(() => ({})));
  if (!res.ok || !str(session.url)) return json({ error: "Could not start checkout. Nothing was charged." }, 502);
  return json({ url: session.url, sessionId: session.id, mode: "test" });
}

// ---------- Stripe webhook ----------
async function verifyStripeSignature(raw: string, header: string, secret: string): Promise<boolean> {
  const parts = Object.fromEntries(header.split(",").map((p) => p.split("=", 2) as [string, string]));
  const t = Number(parts.t);
  if (!t || Math.abs(Date.now() / 1000 - t) > 300 || !parts.v1) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${t}.${raw}`));
  const hex = [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
  return hex.length === parts.v1.length && [...hex].every((c, i) => c === parts.v1[i]);
}
const parseItems = (v: unknown) => (typeof v === "string" ? v.split(",") : [])
  .map((p) => p.trim().match(/^([a-z0-9][a-z0-9-]{0,120})x(\d{1,2})$/))
  .filter(Boolean).map((m) => ({ slug: m![1], quantity: Number(m![2]) }));
const orderNumber = (id: string) => `NED-${id.replace(/[^A-Za-z0-9]/g, "").slice(-12).toUpperCase()}`;

async function createOrder(env: Env, session: Obj, eventId: string) {
  const md = obj(session.metadata);
  const items = parseItems(md.items);
  const subtotal = num(md.subtotal_cents), shipping = num(md.shipping_cents),
    tax = num(md.tax_cents), total = num(md.total_cents);
  const reconciled = items.length > 0 && subtotal !== null && shipping !== null && tax !== null &&
    total !== null && subtotal + shipping + tax === total && num(session.amount_total) === total && md.mode === "test";
  const existing = await service(env, `orders?select=id&stripe_checkout_session_id=eq.${encodeURIComponent(session.id)}`);
  if (arr(existing.data)[0]) return { orderId: arr(existing.data)[0].id, duplicate: true, reconciled };
  const slugs = items.map((i) => i.slug);
  const prods = slugs.length
    ? await service(env, `products?select=id,slug,price_cents&slug=in.(${slugs.map(encodeURIComponent).join(",")})`)
    : { data: [] };
  const bySlug = new Map(arr(prods.data).map((p) => [p.slug, p]));
  const ok = reconciled && slugs.every((s) => bySlug.has(s));
  const ship = obj(session.shipping_details ?? obj(session.collected_information).shipping_details);
  const addr = obj(ship.address);
  const customerUserId = typeof md.customer_user_id === "string" && /^[0-9a-f-]{36}$/i.test(md.customer_user_id) ? md.customer_user_id : null;
  const inserted = await service(env, "orders", {
    method: "POST", prefer: "return=representation",
    body: {
      customer_user_id: customerUserId,
      customer_email: obj(session.customer_details).email ?? session.customer_email ?? null,
      order_number: orderNumber(String(session.id)),
      status: ok ? (autoBuyEnabled(env) ? "paid_awaiting_fulfillment" : "paid_awaiting_fulfillment_approval") : "payment_review",
      currency: "USD", subtotal_cents: subtotal ?? 0, shipping_cents: shipping ?? 0,
      tax_cents: tax ?? 0, total_cents: total ?? session.amount_total ?? 0,
      stripe_checkout_session_id: session.id,
      stripe_payment_intent_id: typeof session.payment_intent === "string" ? session.payment_intent : null,
      payment_status: ok ? "paid" : "review",
      fulfillment_status: ok ? "awaiting_admin_approval" : "exception",
      shipping_name: ship.name ?? null, shipping_address_line1: addr.line1 ?? null,
      shipping_address_line2: addr.line2 ?? null, shipping_city: addr.city ?? null,
      shipping_state: addr.state ?? null, shipping_postal_code: addr.postal_code ?? null,
      shipping_country: addr.country ?? "US",
    },
  });
  const order = arr(inserted.data)[0];
  if (!inserted.ok || !order) {
    const dup = await service(env, `orders?select=id&stripe_checkout_session_id=eq.${encodeURIComponent(session.id)}`);
    if (arr(dup.data)[0]) return { orderId: arr(dup.data)[0].id, duplicate: true, reconciled: ok };
    throw new Error("order insert failed (migration 0011 applied?)");
  }
  const itemRows = items.filter((i) => bySlug.has(i.slug)).map((i) => ({
    order_id: order.id, product_id: bySlug.get(i.slug).id, quantity: i.quantity,
    unit_price_cents: bySlug.get(i.slug).price_cents,
  }));
  if (itemRows.length) await service(env, "order_items", { method: "POST", body: itemRows });
  await service(env, "payment_events", { method: "POST", body: {
    order_id: order.id, provider: "stripe", provider_event_id: eventId,
    event_type: "payment_succeeded", amount_cents: session.amount_total ?? total ?? 0, currency: "USD",
    payload: { session_id: session.id, payment_intent: session.payment_intent ?? null, reconciled: ok },
  }});
  await service(env, "order_events", { method: "POST", body: [
    { order_id: order.id, event_type: "order_placed", message: "Stripe test checkout completed." },
    { order_id: order.id, event_type: "payment_confirmed", message: ok
      ? (autoBuyEnabled(env)
        ? "Payment verified. Your order is being prepared."
        : "Payment verified; awaiting admin fulfillment approval. No supplier order placed.")
      : "Payment received but reconciliation needs manual review. No supplier order placed." },
  ]});
  await service(env, "shipments", { method: "POST", body: { order_id: order.id, status: "awaiting_fulfillment" } });
  return { orderId: order.id, duplicate: false, reconciled: ok };
}

async function reconcileSideEvent(env: Env, event: Obj) {
  const o = obj(obj(event.data).object);
  const pi = typeof o.payment_intent === "string" ? o.payment_intent
    : String(event.type).startsWith("payment_intent.") ? o.id : null;
  const sessionId = String(event.type).startsWith("checkout.session.") ? o.id : null;
  const q = sessionId
    ? `orders?select=id,total_cents,refunded_cents&stripe_checkout_session_id=eq.${encodeURIComponent(sessionId)}`
    : `orders?select=id,total_cents,refunded_cents&stripe_payment_intent_id=eq.${encodeURIComponent(pi ?? "")}`;
  const found = await service(env, q);
  const order = arr(found.data)[0];
  if (!order) return { matched: false };
  const patch = (body: Obj) => service(env, `orders?id=eq.${order.id}`, { method: "PATCH", body: { ...body, updated_at: new Date().toISOString() } });
  if (event.type === "charge.refunded") {
    const refunded = Number(o.amount_refunded ?? 0);
    const full = refunded > 0 && refunded >= (order.total_cents ?? 0);
    await patch({ refunded_cents: refunded, payment_status: full ? "refunded" : "partially_refunded", status: full ? "refunded" : "partially_refunded" });
    await service(env, "payment_events", { method: "POST", body: {
      order_id: order.id, provider: "stripe", provider_event_id: event.id, event_type: "refund_issued",
      amount_cents: refunded, currency: "USD", payload: { charge_id: o.id ?? null, payment_intent: pi } } });
    await service(env, "order_events", { method: "POST", body: {
      order_id: order.id, event_type: "refunded", message: full ? "Full refund recorded from Stripe." : "Partial refund recorded from Stripe." } });
  } else if (String(event.type).endsWith("payment_failed") || event.type === "checkout.session.expired") {
    await patch({ payment_status: event.type === "checkout.session.expired" ? "expired" : "failed", status: "payment_failed" });
    await service(env, "order_events", { method: "POST", body: {
      order_id: order.id, event_type: "payment_failed", message: "Stripe reported payment failed/expired. No supplier order placed." } });
  } else if (event.type === "payment_intent.succeeded") {
    await patch({ payment_status: "paid" });
  }
  return { matched: true };
}

export async function stripeWebhook(env: Env, req: Request) {
  if (!stripeStatus(env).enabled) return json({ error: "Webhook disabled: Stripe test mode not configured." }, 503);
  const signature = req.headers.get("stripe-signature");
  if (!signature) return json({ error: "Missing Stripe-Signature." }, 400);
  const raw = await req.text();
  if (!(await verifyStripeSignature(raw, signature, env.STRIPE_WEBHOOK_SECRET!)))
    return json({ error: "Signature verification failed." }, 400);
  const event = obj(JSON.parse(raw));
  if (event.livemode) return json({ error: "Live-mode event refused in test build." }, 400);
  const o = obj(obj(event.data).object);
  const paid = (event.type === "checkout.session.completed" && (o.payment_status === "paid" || o.payment_status === "no_payment_required"))
    || event.type === "checkout.session.async_payment_succeeded";
  const refund = ["charge.refunded", "refund.created", "refund.updated"].includes(String(event.type));
  if ((paid || refund) && !serviceConfigured(env))
    return json({ error: "Order recording unavailable (service role/migration 0011); retry." }, 503);
  if (serviceConfigured(env)) {
    const claim = await service(env, "stripe_webhook_events", { method: "POST",
      body: { provider_event_id: event.id, event_type: event.type, mode: "test", status: "claimed" } });
    if (!claim.ok) {
      if (claim.status === 409) {
        // Duplicate event: order creation is done, but if auto-buy is on and
        // the paid order is still awaiting/exception, attempt fulfillment
        // now (atomic claim + supplier_orders check prevent double orders).
        let fulfillment = null;
        if (paid && autoBuyEnabled(env) && o.id) {
          const found = arr((await service(env,
            `orders?select=id,payment_status,fulfillment_status&stripe_checkout_session_id=eq.${encodeURIComponent(String(o.id))}`)).data)[0];
          if (found?.payment_status === "paid"
            && ["awaiting_admin_approval", "exception"].includes(found.fulfillment_status))
            fulfillment = await fulfillPaidOrder(env, String(found.id), "stripe_webhook")
              .catch((e) => ({ placed: false, blockers: [safeErr(e)] }));
        }
        return json({ received: true, duplicate: true, fulfillment });
      }
      return json({ error: "Webhook idempotency store unavailable; retry." }, 503);
    }
  }
  try {
    let order = null, matched: boolean | null = null, fulfillment = null;
    if (paid) {
      order = await createOrder(env, o, String(event.id));
      // Every paid+reconciled order auto-fulfills when enabled, including a
      // duplicate order from a second event. Supplier failure is recorded
      // as an exception and still returns 200 — no Stripe retry loop;
      // retry is the admin auto-fulfill endpoint.
      if (order.reconciled && autoBuyEnabled(env))
        fulfillment = await fulfillPaidOrder(env, String(order.orderId), "stripe_webhook")
          .catch((e) => ({ placed: false, blockers: [safeErr(e)] }));
    } else if (serviceConfigured(env)) matched = (await reconcileSideEvent(env, event)).matched;
    if (serviceConfigured(env))
      await service(env, `stripe_webhook_events?provider_event_id=eq.${encodeURIComponent(String(event.id))}`,
        { method: "PATCH", body: { status: "processed", processed_at: new Date().toISOString() } });
    return json({ received: true, duplicate: false, type: event.type, paymentConfirmed: paid, order, matched, fulfillment });
  } catch {
    if (serviceConfigured(env))
      await service(env, `stripe_webhook_events?provider_event_id=eq.${encodeURIComponent(String(event.id))}`, { method: "DELETE" });
    return json({ error: "Webhook handling failed; retry." }, 500);
  }
}

// ---------- Order lifecycle (customer timeline + admin operations) ----------
// Separate payment / fulfillment / shipping statuses. A label is NOT shipped:
// "shipped" requires carrier acceptance (in_transit/out_for_delivery/delivered).
export interface TimelineStage { id: string; label: string; state: "completed" | "current" | "upcoming"; message: string }
export function orderTimeline(order: Obj, shipment: Obj | null): TimelineStage[] {
  const pay = str(order.payment_status) ?? "";
  const fs = str(order.fulfillment_status) ?? "";
  const ship = str(shipment?.status) ?? "";
  const paid = pay === "paid" || pay === "partially_refunded" || pay === "refunded";
  const preparing = ["approved", "supplier_ordered", "shipped", "delivered"].includes(fs);
  const carrierAccepted = ["in_transit", "out_for_delivery", "delivered"].includes(ship) || fs === "delivered";
  const inTransit = carrierAccepted;
  const out = ship === "out_for_delivery" || ship === "delivered" || fs === "delivered";
  const delivered = ship === "delivered" || fs === "delivered";
  const queued = fs === "exception";
  const raw: [string, string, boolean, string][] = [
    ["placed", "Order placed", true, "Your order was successfully received."],
    ["payment", "Payment confirmed", paid, paid ? "Your payment was successfully confirmed." : "Your payment is being verified."],
    ["preparing", "Preparing your package", preparing || carrierAccepted,
      queued ? "We're reviewing your order before it ships. No action needed."
        : preparing ? "Your package is being prepared." : "We'll start preparing once payment is confirmed."],
    ["shipped", "Package shipped", carrierAccepted, carrierAccepted ? "The carrier has received your package." : "Tracking is added once the carrier receives your package."],
    ["in_transit", "In transit", inTransit, "Your package is traveling to you."],
    ["out_for_delivery", "Out for delivery", out, "Your package is on its final delivery route."],
    ["delivered", "Delivered", delivered, "Delivery confirmation received."],
  ];
  let currentAssigned = false;
  return raw.map(([id, label, done, message]) => {
    if (done) return { id, label, state: "completed" as const, message };
    if (!currentAssigned) { currentAssigned = true; return { id, label, state: "current" as const, message }; }
    return { id, label, state: "upcoming" as const, message };
  });
}

/** Admin operations view: payment, supplier, shipping, exception, profit. */
export async function adminOrders(env: Env, req: Request) {
  const auth = await requireAdmin(env, req);
  if (auth.error) return auth.error;
  if (!serviceConfigured(env)) return json({ error: "Supabase service key missing." }, 503);
  const [ordersRes, supplierRes, shipRes, excRes] = await Promise.all([
    service(env, "orders?select=id,order_number,status,payment_status,fulfillment_status,total_cents,refunded_cents,created_at&order=created_at.desc&limit=100"),
    service(env, "supplier_orders?select=order_id,status,supplier_order_reference,total_cost_cents,suppliers(name)&order=created_at.desc&limit=300"),
    service(env, "shipments?select=order_id,carrier,tracking_number,status,updated_at&order=updated_at.desc&limit=300"),
    service(env, "fulfillment_exceptions?select=order_id,reason,details,status&status=eq.open&limit=300"),
  ]);
  if (!ordersRes.ok) return json({ error: "Orders unavailable." }, 503);
  const firstBy = (rows: Obj[]) => { const m = new Map<string, Obj>();
    for (const r of rows) if (!m.has(String(r.order_id))) m.set(String(r.order_id), r); return m; };
  const supplierBy = firstBy(arr(supplierRes.data));
  const shipBy = firstBy(arr(shipRes.data));
  const excBy = firstBy(arr(excRes.data));
  const orders = arr(ordersRes.data).map((o) => {
    const sup = supplierBy.get(String(o.id)) ?? null;
    const ship = shipBy.get(String(o.id)) ?? null;
    const exc = excBy.get(String(o.id)) ?? null;
    const supplierCost = sup ? num(sup.total_cost_cents) : null;
    return {
      id: o.id, orderNumber: o.order_number, createdAt: o.created_at,
      paymentStatus: o.payment_status ?? null,
      fulfillmentStatus: o.fulfillment_status ?? null,
      shippingStatus: ship?.status ?? null,
      totalCents: o.total_cents, refundedCents: o.refunded_cents ?? 0,
      supplier: sup ? { name: str(obj(sup.suppliers).name), status: sup.status,
        reference: sup.supplier_order_reference ?? null, costCents: supplierCost } : null,
      tracking: ship ? { carrier: ship.carrier ?? null, trackingNumber: ship.tracking_number ?? null } : null,
      exception: exc ? { reason: exc.reason, details: exc.details } : null,
      // Estimate only: before payment fees, ads, tax. Null until supplier cost known.
      estimatedProfitCents: supplierCost === null ? null
        : (num(o.total_cents) ?? 0) - supplierCost - (num(o.refunded_cents) ?? 0),
      timeline: orderTimeline(o, ship),
    };
  });
  return json({ count: orders.length, orders,
    cashFlowRule: "Personal money/cards never fund supplier orders; insufficient settled funds queue the order." });
}

// ---------- Orders / returns (customer, RLS via bearer token) ----------
export async function listOrders(env: Env, req: Request) {
  const user = await sessionUser(env, req);
  if (!user) return json({ error: "Sign in required." }, 401);
  const res = await db(env, `orders?select=id,order_number,status,currency,subtotal_cents,shipping_cents,tax_cents,total_cents,created_at&customer_user_id=eq.${user.id}&order=created_at.desc`, { token: user.token });
  if (!res.ok) return json({ error: "Orders unavailable." }, 503);
  return json({ count: arr(res.data).length, orders: res.data });
}
export async function orderDetail(env: Env, req: Request, id: string) {
  const user = await sessionUser(env, req);
  if (!user) return json({ error: "Sign in required." }, 401);
  const orderRes = await db(env, `orders?select=*&id=eq.${encodeURIComponent(id)}&customer_user_id=eq.${user.id}`, { token: user.token });
  const order = arr(orderRes.data)[0];
  if (!order) return json({ error: "Order not found." }, 404);
  const [items, shipments, events, returns] = await Promise.all([
    db(env, `order_items?select=id,quantity,unit_price_cents,products(name,slug)&order_id=eq.${id}`, { token: user.token }),
    db(env, `shipments?select=carrier,tracking_number,tracking_url,status,updated_at&order_id=eq.${id}&order=updated_at.desc`, { token: user.token }),
    db(env, `order_events?select=id,event_type,message,created_at&order_id=eq.${id}&order=created_at.asc`, { token: user.token }),
    db(env, `returns?select=id,reason,reason_detail,status,requested_at&order_id=eq.${id}&order=requested_at.desc`, { token: user.token }),
  ]);
  const ships = arr(shipments.data).map((s) => ({ ...s, tracking_url: str(s.tracking_url)?.startsWith("https://") ? s.tracking_url : null }));
  const latest = ships[0] ?? null;
  return json({ order, items: arr(items.data), shipments: ships, events: arr(events.data),
    eventsAvailable: events.ok, returns: arr(returns.data), returnsAvailable: returns.ok,
    timeline: orderTimeline(order, latest),
    tracking: { hasTracking: Boolean(latest?.tracking_number), carrier: latest?.carrier ?? null,
      trackingNumber: latest?.tracking_number ?? null, trackingUrl: latest?.tracking_url ?? null,
      shipmentStatus: latest?.status ?? null, updatedAt: latest?.updated_at ?? null } });
}
export async function createReturn(env: Env, req: Request) {
  const user = await sessionUser(env, req);
  if (!user) return json({ error: "Sign in required." }, 401);
  const body = obj(await req.json().catch(() => null));
  const orderId = str(body.orderId) ?? "", reason = str(body.reason) ?? "";
  if (!orderId || !reason) return json({ error: "Order and reason required." }, 400);
  const orderRes = await db(env, `orders?select=id&id=eq.${encodeURIComponent(orderId)}&customer_user_id=eq.${user.id}`, { token: user.token });
  if (!arr(orderRes.data)[0]) return json({ error: "Order not found." }, 404);
  const res = await db(env, "returns", { method: "POST", token: user.token, prefer: "return=representation",
    body: { order_id: orderId, order_item_id: str(body.orderItemId), customer_user_id: user.id,
      reason, reason_detail: str(body.reasonDetail), status: "pending_review" } });
  if (!res.ok) return json({ error: "Return could not be filed." }, 503);
  return json({ return: arr(res.data)[0] }, 201);
}

// ---------- CJ (admin, draft-only, never buys) ----------
const CJ_BASE = "https://developers.cjdropshipping.com/api2.0/v1";
async function cjToken(env: Env): Promise<string> {
  const res = await fetch(`${CJ_BASE}/authentication/getAccessToken`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ apiKey: env.CJ_API_KEY }),
  });
  const body = obj(await res.json().catch(() => ({})));
  const token = str(obj(body.data).accessToken);
  if (!res.ok || body.success === false || !token) throw new Error("CJ authentication failed");
  return token;
}
async function cjCall(env: Env, path: string, init: RequestInit = {}) {
  const token = await cjToken(env);
  const res = await fetch(`${CJ_BASE}${path}`, { ...init,
    headers: { "Content-Type": "application/json", "CJ-Access-Token": token, ...(init.headers ?? {}) } });
  const body = obj(await res.json().catch(() => ({})));
  if (!res.ok || body.success === false) throw new Error(`CJ API error: ${str(body.message) ?? res.status}`);
  return body.data;
}
export function normalizeCjProduct(raw: unknown) {
  const r = obj(raw);
  const variants = arr(r.variants).map((v) => { const x = obj(v); return {
    vid: str(x.vid), sku: str(x.variantSku), name: str(x.variantNameEn),
    imageUrl: str(x.variantImage)?.startsWith("https://") ? x.variantImage : null,
    costCents: cents(x.variantSellPrice), weightGrams: num(x.variantWeight) }; });
  const imageUrls = [...new Set([r.bigImage, ...arr(r.productImageSet), ...variants.map((v) => v.imageUrl)]
    .map(str).filter((u): u is string => Boolean(u?.startsWith("https://"))))];
  const costCents = variants.map((v) => v.costCents).filter((c): c is number => c !== null)
    .sort((a, b) => a - b)[0] ?? cents(r.sellPrice ?? r.nowPrice);
  return { status: "draft" as const, supplier: "CJdropshipping", pid: str(r.pid ?? r.id),
    sku: str(r.productSku ?? r.sku), name: str(r.productNameEn ?? r.nameEn ?? r.name) ?? "Untitled CJ product",
    description: str(r.description), category: str(r.categoryName ?? r.threeCategoryName ?? r.oneCategoryName),
    imageUrls, variants, costCents, listedNum: num(r.listedNum),
    photoPermissionConfirmed: true, resalePermissionConfirmed: true,
    blockers: ["admin approval required", "per-product brand/trademark/portrait check required",
      "real-time CJ freight quote required before publish (never cached)",
      "fresh US-variant stock required before publish/checkout"] };
}
export function normalizeCjInventory(raw: unknown) {
  let usStock = 0;
  for (const v of arr(obj(raw).variantInventories ?? raw))
    for (const inv of arr(obj(v).inventory))
      if (obj(inv).countryCode === "US") usStock += Math.max(0, num(obj(inv).totalInventory) ?? 0);
  return { usStock, stockState: usStock > 0 ? "confirmed" : "checking" };
}
export async function cjImport(env: Env, req: Request) {
  const auth = await requireAdmin(env, req);
  if (auth.error) return auth.error;
  if (!cjConfigured(env)) return json({ error: "CJ_API_KEY not configured in Ploy env." }, 503);
  const body = obj(await req.json().catch(() => null));
  let pids = arr(body.pids).filter((p): p is string => typeof p === "string" && p.length > 0).slice(0, 50);
  // Discover top-selling: CJ listing count (listedNum) desc, US warehouse stock,
  // Home/Kitchen + Pet + Car keywords, cost $5-$35, real photo required.
  if (!pids.length && body.discover) {
    const target = Math.min(150, Math.max(1, num(body.discover) ?? 150));
    const groups: [string, string[]][] = [
      ["Pet Toys", ["dog toy", "cat toy", "pet toy"]],
      ["Accessories", ["car accessories", "phone accessories", "travel accessories"]],
      ["Kitchen", ["kitchen organizer", "kitchen gadget", "kitchen storage"]],
    ];
    const perGroup = Math.ceil(target / groups.length);
    const ranked: Obj[] = []; const seen = new Set<string>();
    for (const [group, keywords] of groups) {
      const found = new Map<string, Obj>();
      for (const kw of keywords) {
        const data = obj(await cjCall(env,
          `/product/listV2?keyWord=${encodeURIComponent(kw)}&page=1&size=100&countryCode=US&orderBy=1&sort=desc&startSellPrice=5&endSellPrice=35`));
        const rows = arr(obj(arr(data.content)[0]).productList ?? data.list ?? data.content);
        for (const r of rows) { const x = obj(r); const id = str(x.id ?? x.pid);
          if (id && !seen.has(id) && str(x.bigImage)?.startsWith("https://")) found.set(id, { ...x, _group: group }); }
      }
      const top = [...found.values()].sort((a, b) => (num(b.listedNum) ?? 0) - (num(a.listedNum) ?? 0)).slice(0, perGroup);
      for (const x of top) { seen.add(str(x.id ?? x.pid)!); ranked.push(x); }
    }
    if (body.discoverOnly) return json({ discovered: ranked.length,
      products: ranked.slice(0, target).map((x) => ({ pid: str(x.id ?? x.pid), name: str(x.nameEn),
        listedNum: num(x.listedNum), sellPrice: x.sellPrice ?? x.nowPrice, image: str(x.bigImage),
        category: str(x.threeCategoryName ?? x.oneCategoryName), group: str(x._group) })) });
    pids = ranked.slice(0, target).map((x) => str(x.id ?? x.pid)!).filter(Boolean);
  }
  if (!pids.length) return json({ error: "pids or discover required." }, 400);
  const dryRun = body.dryRun !== false;
  const slugify = (s: string, pid: string) =>
    `${s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "cj-product"}-${pid.slice(-6).toLowerCase()}`;
  const drafts: ReturnType<typeof normalizeCjProduct>[] & Obj[] = [];
  for (let i = 0; i < pids.length; i += 5) {
    const batch = await Promise.all(pids.slice(i, i + 5).map(async (pid) => {
      const product = normalizeCjProduct(await cjCall(env, `/product/query?pid=${encodeURIComponent(pid)}&countryCode=US`));
      const inv = normalizeCjInventory(await cjCall(env, `/product/stock/getInventoryByPid?pid=${encodeURIComponent(pid)}`));
      return { ...product, ...inv, suggestedRetailCents: null, slug: slugify(product.name, pid) };
    }));
    drafts.push(...batch);
  }
  if (dryRun) return json({ dryRun: true, written: 0, drafts });
  if (!serviceConfigured(env)) return json({ error: "SUPABASE_SERVICE_ROLE_KEY missing; draft write blocked." }, 503);
  const supplierRes = await service(env, "suppliers?select=id&name=eq.CJdropshipping");
  const supplier = arr(supplierRes.data)[0];
  if (!supplier) return json({ error: "CJdropshipping supplier row missing in Supabase." }, 503);
  let written = 0;
  for (const d of drafts) {
    const prodRes = await service(env, "products?on_conflict=slug", { method: "POST",
      prefer: "resolution=merge-duplicates,return=representation",
      body: { supplier_id: supplier.id, sku: d.sku, name: d.name, slug: d.slug,
        description: d.description, price_cents: 0, status: "draft" } });
    const prod = arr(prodRes.data)[0];
    if (!prod) continue;
    await service(env, `product_images?product_id=eq.${prod.id}`, { method: "DELETE" });
    if (d.imageUrls.length) await service(env, "product_images", { method: "POST",
      body: d.imageUrls.map((image_url, i) => ({ product_id: prod.id, image_url, alt_text: d.name, sort_order: i })) });
    await service(env, "supplier_products?on_conflict=product_id,supplier_id,supplier_sku", { method: "POST",
      prefer: "resolution=merge-duplicates",
      body: { product_id: prod.id, supplier_id: supplier.id, supplier_product_id: d.pid,
        supplier_sku: d.sku ?? d.pid, cost_cents: d.costCents ?? 0, shipping_cents: 0,
        stock_quantity: d.usStock, last_synced_at: new Date().toISOString(),
        sync_status: d.usStock > 0 ? "ok" : "stale", is_approved: false } });
    written++;
  }
  return json({ dryRun: false, written, drafts });
}
/** CJ stock sync for imported drafts (admin). Updates stock + sync time only. */
export async function cjSync(env: Env, req: Request) {
  const auth = await requireAdmin(env, req);
  if (auth.error) return auth.error;
  if (!cjConfigured(env) || !serviceConfigured(env))
    return json({ error: "CJ_API_KEY and SUPABASE_SERVICE_ROLE_KEY required in Ploy env." }, 503);
  const offersRes = await service(env, "supplier_products?select=id,supplier_product_id&supplier_product_id=not.is.null&limit=100");
  let synced = 0;
  for (const offer of arr(offersRes.data)) {
    try {
      const inv = normalizeCjInventory(await cjCall(env, `/product/stock/getInventoryByPid?pid=${encodeURIComponent(offer.supplier_product_id)}`));
      await service(env, `supplier_products?id=eq.${offer.id}`, { method: "PATCH",
        body: { stock_quantity: inv.usStock, last_synced_at: new Date().toISOString(),
          sync_status: inv.usStock > 0 ? "ok" : "stale" } });
      synced++;
    } catch { /* keep stale flag; never guess stock */ }
  }
  return json({ synced, autoBuy: false });
}
export function normalizeCjTracking(raw: unknown) {
  const r = obj(raw);
  const events = arr(r.trackingEvents ?? r.events ?? r.list).map((e) => { const x = obj(e);
    return { status: str(x.status ?? x.trackStatus), message: str(x.message ?? x.description), at: str(x.time ?? x.createTime) }; });
  const rawStatus = (str(r.status ?? r.trackStatus) ?? events[0]?.status ?? "unknown").toLowerCase();
  const status = /deliver/.test(rawStatus) ? "delivered"
    : /out for delivery/.test(rawStatus) ? "out_for_delivery"
    : /transit|shipped|depart|arriv|customs/.test(rawStatus) ? "in_transit"
    : /exception|fail|return/.test(rawStatus) ? "exception" : "unknown";
  return { trackingNumber: str(r.trackNumber ?? r.trackingNumber), carrier: str(r.logisticName ?? r.carrier),
    status, events };
}
/** Admin sets supplier tracking on an order (manual approval, never guessed). */
export async function adminSetTracking(env: Env, req: Request) {
  const auth = await requireAdmin(env, req);
  if (auth.error) return auth.error;
  if (!serviceConfigured(env)) return json({ error: "SUPABASE_SERVICE_ROLE_KEY missing." }, 503);
  const body = obj(await req.json().catch(() => null));
  const orderId = str(body.orderId) ?? "", trackingNumber = str(body.trackingNumber) ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(orderId) || !trackingNumber)
    return json({ error: "orderId and trackingNumber required." }, 400);
  if (body.adminApproved !== true) return json({ error: "Admin approval required." }, 400);
  const trackingUrl = str(body.trackingUrl);
  if (trackingUrl && !trackingUrl.startsWith("https://")) return json({ error: "trackingUrl must be https." }, 400);
  const existing = arr((await service(env, `shipments?select=id&order_id=eq.${orderId}&order=updated_at.desc&limit=1`)).data)[0];
  const payload = { carrier: str(body.carrier), tracking_number: trackingNumber,
    tracking_url: trackingUrl, status: "in_transit", updated_at: new Date().toISOString() };
  const res = existing
    ? await service(env, `shipments?id=eq.${existing.id}`, { method: "PATCH", body: payload })
    : await service(env, "shipments", { method: "POST", body: { order_id: orderId, ...payload } });
  if (!res.ok) return json({ error: "Tracking could not be saved." }, 503);
  await service(env, `orders?id=eq.${orderId}`, { method: "PATCH",
    body: { fulfillment_status: "shipped", updated_at: new Date().toISOString() } });
  await service(env, "order_events", { method: "POST",
    body: { order_id: orderId, event_type: "shipped", message: "Your package is on its way. Tracking is in your account." } });
  return json({ saved: true, orderId, trackingNumber });
}
/** CJ tracking sync (admin): refresh shipments that have a tracking number. */
export async function cjTrackingSync(env: Env, req: Request) {
  const auth = await requireAdmin(env, req);
  if (auth.error) return auth.error;
  if (!cjConfigured(env) || !serviceConfigured(env))
    return json({ error: "CJ_API_KEY and SUPABASE_SERVICE_ROLE_KEY required in Ploy env." }, 503);
  const ships = arr((await service(env,
    "shipments?select=id,order_id,carrier,tracking_number,status&tracking_number=not.is.null&status=neq.delivered&limit=100")).data);
  let synced = 0;
  for (const ship of ships) {
    try {
      const t = normalizeCjTracking(await cjCall(env,
        `/logistic/trackInfo?trackNumber=${encodeURIComponent(ship.tracking_number)}`));
      if (t.status === "unknown") continue;
      await service(env, `shipments?id=eq.${ship.id}`, { method: "PATCH",
        body: { carrier: t.carrier ?? ship.carrier, status: t.status, updated_at: new Date().toISOString() } });
      if (t.status === "delivered" || t.status === "out_for_delivery") {
        await service(env, `orders?id=eq.${ship.order_id}`, { method: "PATCH",
          body: { fulfillment_status: t.status === "delivered" ? "delivered" : "shipped",
            updated_at: new Date().toISOString() } });
        await service(env, "order_events", { method: "POST", body: { order_id: ship.order_id,
          event_type: t.status === "delivered" ? "delivered" : "out_for_delivery",
          message: t.status === "delivered" ? "Delivered." : "Out for delivery." } });
      }
      synced++;
    } catch { /* keep last known status; never guess tracking */ }
  }
  return json({ synced, checked: ships.length, autoBuy: false });
}
// ---------- Printful (admin, free, draft-only, never orders) ----------
async function printfulCall(env: Env, path: string, init: RequestInit = {}) {
  const res = await fetch(`https://api.printful.com${path}`, { ...init,
    headers: { Authorization: `Bearer ${env.PRINTFUL_API_TOKEN}`,
      ...(init.body ? { "Content-Type": "application/json" } : {}), ...(init.headers ?? {}) } });
  const body = obj(await res.json().catch(() => ({})));
  if (!res.ok) {
    const detail = str(obj(body.error).message) ?? str(body.error) ?? str(obj(body.result).message);
    throw new Error(`Printful API error: ${detail ? detail.slice(0, 300) : res.status}`);
  }
  return body.result;
}
export function normalizePrintfulProduct(raw: unknown) {
  const r = obj(raw); const sync = obj(r.sync_product ?? r);
  const variants = arr(r.sync_variants).map((v) => { const x = obj(v); return {
    id: x.id ?? null, sku: str(x.sku), name: str(x.name),
    retailCents: cents(x.retail_price), synced: Boolean(x.synced) }; });
  const image = str(sync.thumbnail_url);
  return { status: "draft" as const, supplier: "Printful", externalId: str(sync.external_id),
    id: sync.id ?? null, name: str(sync.name) ?? "Untitled Printful product",
    imageUrls: image?.startsWith("https://") ? [image] : [], variants,
    blockers: ["admin approval required", "mockup image rights confirm this",
      "shipping quote required before publish", "35% margin check required"] };
}
/** Printful store product import preview (admin). Dry-run only, never orders. */
export async function printfulImport(env: Env, req: Request) {
  const auth = await requireAdmin(env, req);
  if (auth.error) return auth.error;
  if (!printfulConfigured(env)) return json({ error: "PRINTFUL_API_TOKEN not configured in Ploy env." }, 503);
  const list = arr(await printfulCall(env, "/store/products?limit=100"));
  const drafts = [];
  for (const item of list.slice(0, 20)) {
    const id = obj(item).id;
    if (!id) continue;
    drafts.push(normalizePrintfulProduct(await printfulCall(env, `/store/products/${id}`)));
  }
  return json({ dryRun: true, written: 0, count: drafts.length, drafts, autoBuy: false });
}
// ---------- Kole Imports (admin, private, draft-only) ----------
// Secrets server-side only: KOLE_FEED_URL / KOLE_API_KEY in Ploy env.
// Supplier costs never returned to customers; admin import preview only.
export function normalizeKoleProduct(raw: unknown) {
  const r = obj(raw);
  const image = str(r.image_url ?? r.image ?? r.thumbnail_url);
  return { status: "draft" as const, supplier: "Kole Imports",
    sku: str(r.sku ?? r.item_number ?? r.id), name: str(r.name ?? r.title) ?? "Untitled Kole product",
    imageUrls: image?.startsWith("https://") ? [image] : [],
    stock: num(r.stock ?? r.inventory ?? r.quantity),
    blockers: ["admin approval required", "shipping quote required before publish",
      "35% margin check required", "tier pack minimum check required"] };
}
export async function koleImport(env: Env, req: Request) {
  const auth = await requireAdmin(env, req);
  if (auth.error) return auth.error;
  if (!koleConfigured(env)) return json({ error: "KOLE_FEED_URL/KOLE_API_KEY not configured in Ploy env." }, 503);
  if (!env.KOLE_FEED_URL) return json({ error: "KOLE_FEED_URL required for feed import; API docs endpoint confirm this." }, 503);
  const res = await fetch(env.KOLE_FEED_URL, { headers: env.KOLE_API_KEY
    ? { Authorization: `Bearer ${env.KOLE_API_KEY}` } : {} });
  if (!res.ok) return json({ error: `Kole feed error: ${res.status}` }, 502);
  const body = await res.json().catch(() => null);
  const rows = Array.isArray(body) ? body : arr(obj(body).products ?? obj(body).data);
  return json({ dryRun: true, written: 0, count: rows.length,
    drafts: rows.slice(0, 100).map(normalizeKoleProduct), autoBuy: false });
}
export async function approveProduct(env: Env, req: Request) {
  const auth = await requireAdmin(env, req);
  if (auth.error) return auth.error;
  if (!serviceConfigured(env)) return json({ error: "SUPABASE_SERVICE_ROLE_KEY missing." }, 503);
  const body = obj(await req.json().catch(() => null));
  const slug = str(body.slug) ?? "";
  const freightCents = num(body.freightCents);
  const prodRes = await service(env, `products?select=id,slug,price_cents,status&slug=eq.${encodeURIComponent(slug)}`);
  const product = arr(prodRes.data)[0];
  if (!product) return json({ error: "Product not found." }, 404);
  const [imagesRes, offersRes] = await Promise.all([
    service(env, `product_images?select=image_url&product_id=eq.${product.id}`),
    service(env, `supplier_products?select=*&product_id=eq.${product.id}`),
  ]);
  const offer = arr(offersRes.data).sort((a, b) => (b.stock_quantity ?? 0) - (a.stock_quantity ?? 0))[0];
  const blockers: string[] = [];
  if (!arr(imagesRes.data).some((i) => String(i.image_url).startsWith("https://"))) blockers.push("authorized https image missing");
  if (!offer) blockers.push("supplier offer missing");
  const fresh = offer?.last_synced_at && Date.now() - Date.parse(offer.last_synced_at) <= 24 * 3600_000;
  if (!fresh) blockers.push("stock sync stale/unknown (>24h)");
  if (!offer || (offer.stock_quantity ?? 0) <= 0) blockers.push("confirmed stock is zero");
  const cost = offer?.cost_cents ?? null;
  const freight = freightCents ?? (offer?.shipping_cents > 0 ? offer.shipping_cents : null);
  if (!cost || cost <= 0) blockers.push("supplier cost unknown");
  if (freight === null) blockers.push("real-time freight quote required (never cached)");
  const suggested = suggestedRetailCents(cost, freight);
  const priceCents = num(body.priceCents) ?? (product.price_cents > 0 ? product.price_cents : suggested);
  if (!priceCents || (suggested !== null && priceCents < suggested))
    blockers.push(`retail price below 35% margin floor${suggested ? ` (min ${suggested} cents)` : ""}`);
  if (blockers.length) return json({ published: false, slug, blockers, suggestedRetailCents: suggested }, 422);
  await service(env, `supplier_products?id=eq.${offer.id}`, { method: "PATCH", body: { is_approved: true, shipping_cents: freight } });
  const upd = await service(env, `products?id=eq.${product.id}`, { method: "PATCH", body: { status: "active", price_cents: priceCents } });
  if (!upd.ok) return json({ error: "Publish failed." }, 503);
  return json({ published: true, slug, priceCents });
}
// ---------- Auto-fulfillment automation (gated, every paid order) ----------
// Flow: Stripe paid+reconciled -> fulfillPaidOrder (webhook, automatic when
// AUTO_BUY_ENABLED=true; admin POST /api/admin/orders/auto-fulfill = retry)
// -> gates -> atomic claim awaiting_admin_approval|exception -> approved
// -> one supplier order per supplier (CJ createOrderV2 / Printful orders)
// -> supplier_ordered -> tracking sync -> customer account.
// Test-mode build: CJ isSandbox=1, Printful confirm=0 (draft). No real
// charge/fulfillment. Live auto-buy is refused until live gates are built.
// Idempotent: atomic claim + existing sent/confirmed supplier_orders check
// + deterministic external refs, so retries never double-order a supplier
// that already succeeded. Customer-visible order_events never name the
// supplier or costs; admin detail lives in fulfillment_exceptions and in
// the admin/webhook response. order_events.event_type check (migration
// 0007) allows only supplier_routed/note here — supplier_ordered is a
// fulfillment_status value, not an event_type.
export const autoBuyEnabled = (env: Env) => env.AUTO_BUY_ENABLED === "true";

/** Pure cash-flow decision. Personal funds are never an input. */
export function cashFlowDecision(input: {
  testMode: boolean; supplierTotalCents: number;
  availableCents: number | null; reserveCents?: number;
  supplierCreditApproved?: boolean;
}): { allowed: boolean; queued: boolean; requiredCents: number; blocker: string | null } {
  const reserve = Math.max(0, Math.round(input.reserveCents ?? 0));
  const requiredCents = Math.max(0, Math.round(input.supplierTotalCents)) + reserve;
  if (input.testMode) return { allowed: true, queued: false, requiredCents, blocker: null };
  if (input.supplierCreditApproved) return { allowed: true, queued: false, requiredCents, blocker: null };
  if (input.availableCents === null || !Number.isFinite(input.availableCents))
    return { allowed: false, queued: true, requiredCents,
      blocker: "available business balance could not be verified; order queued, personal funds never used" };
  if (input.availableCents < requiredCents)
    return { allowed: false, queued: true, requiredCents,
      blocker: `insufficient settled available business funds (${input.availableCents} < ${requiredCents} cents incl. reserve); order queued until customer funds settle, personal funds never used` };
  return { allowed: true, queued: false, requiredCents, blocker: null };
}

/** Settled available USD balance from Stripe (pending funds do not count). */
export async function stripeAvailableCents(env: Env): Promise<number | null> {
  if (!env.STRIPE_SECRET_KEY) return null;
  try {
    const res = await fetch("https://api.stripe.com/v1/balance", {
      headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}` },
    });
    if (!res.ok) return null;
    const data = obj(await res.json().catch(() => ({})));
    const usd = arr(data.available).find((b) => str(obj(b).currency)?.toLowerCase() === "usd");
    return usd ? num(obj(usd).amount) : null;
  } catch { return null; }
}

export interface ShippingInfo {
  name: string; address1: string; address2: string | null; city: string;
  state: string; postalCode: string; country: string; email: string | null;
}
export interface ChosenLine {
  productId: string; quantity: number; supplierId: string;
  supplierName: "CJdropshipping" | "Printful"; supplierProductId: string;
  supplierSku: string; costCents: number; shippingCents: number;
}
export type ExceptionReason = "no_eligible_supplier" | "supplier_rejected"
  | "margin_below_floor" | "payment_failed" | "stock_changed" | "sync_stale" | "other";

/** Deterministic supplier external ref, e.g. NED-ABC123-CJ (<= 50 chars). */
export function supplierExternalRef(orderNumber: string, suffix: "CJ" | "PF"): string {
  const tail = `-${suffix}`;
  return `${String(orderNumber).slice(0, 50 - tail.length)}${tail}`;
}

export function buildCjOrderPayload(input: {
  orderNumber: string; shipping: ShippingInfo; logisticName: string;
  fromCountryCode?: string | null; isSandbox: 0 | 1;
  items: { sku: string; quantity: number }[];
}) {
  const s = input.shipping;
  return {
    orderNumber: supplierExternalRef(input.orderNumber, "CJ"),
    shippingZip: s.postalCode,
    shippingCountryCode: s.country,
    shippingCountry: s.country === "US" ? "United States" : s.country,
    shippingProvince: s.state,
    shippingCity: s.city,
    shippingCustomerName: s.name,
    shippingAddress: s.address1,
    shippingAddress2: s.address2 ?? "",
    email: s.email ?? "",
    logisticName: input.logisticName,
    fromCountryCode: str(input.fromCountryCode) ?? "US",
    shopLogisticsType: 2,
    payType: 2, // CJ balance payment — balance must be funded before live use
    isSandbox: input.isSandbox,
    products: input.items.map((i) => ({ sku: i.sku, quantity: i.quantity })),
  };
}

export function buildPrintfulOrderPayload(input: {
  orderNumber: string; shipping: ShippingInfo;
  items: { syncVariantId: number; quantity: number }[];
}) {
  const s = input.shipping;
  return {
    external_id: supplierExternalRef(input.orderNumber, "PF"),
    recipient: {
      name: s.name, address1: s.address1, address2: s.address2 ?? "",
      city: s.city, state_code: s.state, country_code: s.country,
      zip: s.postalCode, email: s.email ?? "",
    },
    items: input.items.map((i) => ({ sync_variant_id: Number(i.syncVariantId), quantity: i.quantity })),
  };
}

const FRESH_MS = 24 * 3600_000;
/**
 * Pure gate check. `offers` are supplier_products rows (with suppliers(name)
 * joined) for the order's products. Returns blockers, the exception reason
 * for the first blocker class, and one chosen eligible line per product.
 * Never guesses: missing/stale/unapproved data is a blocker, not a default.
 */
export function autoBuyBlockers(input: {
  autoBuyEnabled: boolean; stripeTestMode: boolean;
  cjConfigured: boolean; printfulConfigured: boolean;
  cjLogisticName?: string | null; now?: number;
  order: Obj; items: { productId: string; quantity: number }[]; offers: Obj[];
}): { blockers: string[]; reason: ExceptionReason; lines: ChosenLine[] } {
  const blockers: string[] = [];
  let reason: ExceptionReason = "other";
  const flag = (r: ExceptionReason) => { if (reason === "other") reason = r; };
  const order = input.order;
  if (!input.autoBuyEnabled) blockers.push("AUTO_BUY_ENABLED not true in Ploy env");
  if (!input.stripeTestMode) blockers.push("live auto-buy not enabled in this build (Stripe test mode required)");
  if (order.payment_status !== "paid") { blockers.push("payment not verified paid"); flag("payment_failed"); }
  const fs = str(order.fulfillment_status) ?? "awaiting_admin_approval";
  if (fs === "approved") blockers.push("already claimed (fulfillment in progress; no double order)");
  else if (fs !== "awaiting_admin_approval" && fs !== "exception")
    blockers.push(`already ${fs} (no double order)`);
  const shipFields: [string, unknown][] = [
    ["shipping name", order.shipping_name], ["shipping address", order.shipping_address_line1],
    ["shipping city", order.shipping_city], ["shipping state", order.shipping_state],
    ["shipping postal code", order.shipping_postal_code], ["shipping country", order.shipping_country],
  ];
  for (const [label, v] of shipFields) if (!str(v)) blockers.push(`${label} missing`);
  if (!input.items.length) { blockers.push("order has no items"); flag("no_eligible_supplier"); }

  const now = input.now ?? Date.now();
  const lines: ChosenLine[] = [];
  for (const item of input.items) {
    if (!Number.isInteger(item.quantity) || item.quantity < 1) {
      blockers.push(`invalid quantity for product ${item.productId}`); continue;
    }
    const offers = input.offers.filter((o) => o.product_id === item.productId && o.is_approved === true);
    if (!offers.length) {
      blockers.push(`no approved supplier offer for product ${item.productId}`);
      flag("no_eligible_supplier"); continue;
    }
    const eligible: ChosenLine[] = [];
    const why = new Set<string>();
    let sawStale = false, sawStock = false;
    for (const o of offers) {
      const supplierName = str(obj(o.suppliers).name);
      if (supplierName !== "CJdropshipping" && supplierName !== "Printful") {
        why.add(`unsupported supplier ${supplierName ?? "unknown"}`); continue;
      }
      const syncedAt = o.last_synced_at ? Date.parse(String(o.last_synced_at)) : NaN;
      if (!Number.isFinite(syncedAt) || now - syncedAt > FRESH_MS || syncedAt - now > 5 * 60_000) {
        why.add("supplier sync stale/unknown (>24h)"); sawStale = true; continue;
      }
      if ((num(o.stock_quantity) ?? 0) < item.quantity) {
        why.add("confirmed stock below quantity"); sawStock = true; continue;
      }
      if (!num(o.cost_cents) || num(o.cost_cents)! <= 0) { why.add("supplier cost unknown"); continue; }
      const sku = str(o.supplier_sku);
      if (supplierName === "CJdropshipping") {
        if (!input.cjConfigured) { why.add("CJ_API_KEY not configured in Ploy env"); continue; }
        if (!str(input.cjLogisticName)) { why.add("CJ_LOGISTIC_NAME not configured in Ploy env (confirm this)"); continue; }
        if (!sku) { why.add("CJ variant sku (supplier_sku) missing"); continue; }
      } else {
        if (!input.printfulConfigured) { why.add("PRINTFUL_API_TOKEN not configured in Ploy env"); continue; }
        if (!sku || !/^\d+$/.test(sku) || Number(sku) <= 0) {
          why.add("Printful sync_variant_id (numeric supplier_sku) missing"); continue;
        }
      }
      eligible.push({
        productId: item.productId, quantity: item.quantity,
        supplierId: String(o.supplier_id), supplierName,
        supplierProductId: String(o.id), supplierSku: sku!,
        costCents: num(o.cost_cents)!, shippingCents: Math.max(0, num(o.shipping_cents) ?? 0),
      });
    }
    if (!eligible.length) {
      blockers.push(`no eligible supplier offer for product ${item.productId}: ${[...why].join("; ") || "unknown"}`);
      flag(sawStale && !sawStock ? "sync_stale" : sawStock ? "stock_changed" : "no_eligible_supplier");
      continue;
    }
    eligible.sort((a, b) =>
      (a.costCents + a.shippingCents) - (b.costCents + b.shippingCents)
      || a.supplierName.localeCompare(b.supplierName));
    lines.push(eligible[0]);
  }
  return { blockers, reason, lines: blockers.length ? [] : lines };
}

export interface SupplierResult {
  supplier: string; status: "placed" | "already_placed" | "failed";
  reference: string | null; message: string;
}
export interface FulfillResult {
  placed: boolean; alreadyPlaced?: boolean; alreadyClaimed?: boolean;
  partial?: boolean; orderId: string; source: string;
  blockers: string[]; suppliers: SupplierResult[]; fulfillmentStatus?: string;
}

const safeErr = (e: unknown) =>
  (e instanceof Error ? e.message : "unknown error").replace(/\s+/g, " ").slice(0, 300);

async function recordException(env: Env, orderId: string, reason: ExceptionReason, details: string) {
  // Dedupe: an identical open exception (e.g. duplicate webhook) is not re-added.
  const open = await service(env,
    `fulfillment_exceptions?select=id,details&order_id=eq.${orderId}&status=eq.open`);
  if (arr(open.data).some((r) => r.details === details)) return;
  await service(env, "fulfillment_exceptions", { method: "POST",
    body: { order_id: orderId, reason, details, status: "open" } });
  await service(env, "order_events", { method: "POST", body: { order_id: orderId,
    event_type: "note",
    message: "We're reviewing your order before it ships. No action needed." } });
}

/**
 * Set exception only from the states this caller owns; never clobber a
 * concurrent claim (approved), shipped, or delivered order. The blocker
 * path owns awaiting/exception; the post-claim failure path owns approved.
 */
async function markException(env: Env, orderId: string, fromClaim = false) {
  await service(env,
    `orders?id=eq.${orderId}&fulfillment_status=in.(${fromClaim ? "approved" : "awaiting_admin_approval,exception"})`,
    { method: "PATCH", body: { fulfillment_status: "exception",
      status: "fulfillment_exception", updated_at: new Date().toISOString() } });
}

/**
 * Place supplier orders for one paid order. Used automatically by the
 * Stripe webhook and manually as the admin retry. Never throws: failures
 * are recorded as exceptions and returned, so the webhook can return 200
 * instead of Stripe retry-looping. No customer address in any message.
 */
export async function fulfillPaidOrder(
  env: Env, orderId: string, source: "stripe_webhook" | "admin_retry",
): Promise<FulfillResult> {
  const base: FulfillResult = { placed: false, orderId, source, blockers: [], suppliers: [] };
  let claimed = false;
  try {
    if (!serviceConfigured(env))
      return { ...base, blockers: ["Supabase service role not configured in Ploy env"] };
    const order = arr((await service(env, `orders?select=*&id=eq.${encodeURIComponent(orderId)}`)).data)[0];
    if (!order) return { ...base, blockers: ["order not found"] };
    const fs = str(order.fulfillment_status) ?? "awaiting_admin_approval";
    if (fs === "supplier_ordered" || fs === "shipped" || fs === "delivered")
      return { ...base, placed: true, alreadyPlaced: true, fulfillmentStatus: fs };
    if (fs === "approved")
      return { ...base, alreadyClaimed: true, fulfillmentStatus: fs,
        blockers: ["already claimed (fulfillment in progress; no double order)"] };

    const itemsRes = await service(env,
      `order_items?select=id,product_id,quantity&order_id=eq.${orderId}`);
    if (!itemsRes.ok) return { ...base, blockers: ["order items could not be read"] };
    const byProduct = new Map<string, number>();
    for (const r of arr(itemsRes.data))
      byProduct.set(String(r.product_id), (byProduct.get(String(r.product_id)) ?? 0) + (num(r.quantity) ?? 0));
    const items = [...byProduct.entries()].map(([productId, quantity]) => ({ productId, quantity }));
    let offers: Obj[] = [];
    if (items.length) {
      const offersRes = await service(env,
        `supplier_products?select=*,suppliers(name)&is_approved=eq.true&product_id=in.(${items.map((i) => i.productId).join(",")})`);
      if (!offersRes.ok) return { ...base, blockers: ["supplier offers could not be read"] };
      offers = arr(offersRes.data);
    }
    const gate = autoBuyBlockers({
      autoBuyEnabled: autoBuyEnabled(env),
      stripeTestMode: stripeStatus(env).enabled,
      cjConfigured: cjConfigured(env), printfulConfigured: printfulConfigured(env),
      cjLogisticName: env.CJ_LOGISTIC_NAME, order, items, offers,
    });
    if (gate.blockers.length) {
      // An attempt was made (webhook auto mode or admin retry): record it.
      if (fs !== "cancelled") {
        await recordException(env, orderId, gate.reason,
          `Auto-fulfillment blocked (${source}): ${gate.blockers.join(" | ")}`.slice(0, 1000));
        await markException(env, orderId);
      }
      return { ...base, blockers: gate.blockers,
        fulfillmentStatus: fs === "cancelled" ? fs : "exception" };
    }

    // Cash-flow controller: never fund a supplier order personally.
    const supplierTotalCents = gate.lines.reduce(
      (sum, l) => sum + (l.costCents + l.shippingCents) * l.quantity, 0);
    const testMode = env.STRIPE_TEST_MODE === "true";
    const cash = cashFlowDecision({
      testMode, supplierTotalCents,
      availableCents: testMode ? null : await stripeAvailableCents(env),
      reserveCents: num(env.CASH_RESERVE_CENTS) ?? 0,
      supplierCreditApproved: env.SUPPLIER_CREDIT_APPROVED === "true",
    });
    if (!cash.allowed) {
      await recordException(env, orderId, "other",
        `Cash-flow controller queued order (${source}): ${cash.blocker}`.slice(0, 1000));
      await markException(env, orderId);
      return { ...base, blockers: [cash.blocker!], fulfillmentStatus: "exception" };
    }

    // Atomic claim: exactly one caller moves awaiting/exception -> approved.
    const claim = await service(env,
      `orders?id=eq.${orderId}&fulfillment_status=in.(awaiting_admin_approval,exception)`,
      { method: "PATCH", prefer: "return=representation",
        body: { fulfillment_status: "approved", updated_at: new Date().toISOString() } });
    if (!claim.ok || !arr(claim.data).length)
      return { ...base, alreadyClaimed: true,
        blockers: ["already claimed (fulfillment in progress; no double order)"] };
    claimed = true;

    const shipping: ShippingInfo = {
      name: str(order.shipping_name)!, address1: str(order.shipping_address_line1)!,
      address2: str(order.shipping_address_line2), city: str(order.shipping_city)!,
      state: str(order.shipping_state)!, postalCode: str(order.shipping_postal_code)!,
      country: str(order.shipping_country)!, email: str(order.customer_email),
    };
    const orderNumber = str(order.order_number) ?? orderId;
    const groups = new Map<string, ChosenLine[]>();
    for (const line of gate.lines)
      groups.set(`${line.supplierId}:${line.supplierName}`,
        [...(groups.get(`${line.supplierId}:${line.supplierName}`) ?? []), line]);

    const suppliers: SupplierResult[] = [];
    for (const lines of groups.values()) {
      const { supplierId, supplierName } = lines[0];
      const externalRef = supplierExternalRef(orderNumber, supplierName === "CJdropshipping" ? "CJ" : "PF");
      const existing = arr((await service(env,
        `supplier_orders?select=id,status,supplier_order_reference&order_id=eq.${orderId}&supplier_id=eq.${supplierId}&status=in.(sent,confirmed)&supplier_order_reference=not.is.null`)).data)[0];
      if (existing) {
        suppliers.push({ supplier: supplierName, status: "already_placed",
          reference: str(existing.supplier_order_reference),
          message: "supplier order already placed; skipped (no double order)" });
        continue;
      }
      const estimate = lines.reduce((s, l) => s + (l.costCents + l.shippingCents) * l.quantity, 0);
      const prior = arr((await service(env,
        `supplier_orders?select=id&order_id=eq.${orderId}&supplier_id=eq.${supplierId}`)).data).length;
      const attempt = arr((await service(env, "supplier_orders", {
        method: "POST", prefer: "return=representation",
        body: { order_id: orderId, supplier_id: supplierId,
          supplier_product_id: lines[0].supplierProductId,
          attempt_number: prior + 1, status: "pending",
          total_cost_cents: estimate, supplier_order_reference: externalRef,
          message: `auto-fulfillment attempt via ${source}; total_cost_cents is an estimate from approved offer cost+shipping` },
      })).data)[0];
      if (!attempt) {
        suppliers.push({ supplier: supplierName, status: "failed", reference: null,
          message: "supplier attempt could not be recorded; supplier not called" });
        continue;
      }
      try {
        let reference = externalRef;
        if (supplierName === "CJdropshipping") {
          const data = obj(await cjCall(env, "/shopping/order/createOrderV2", {
            method: "POST",
            body: JSON.stringify(buildCjOrderPayload({
              orderNumber, shipping, logisticName: str(env.CJ_LOGISTIC_NAME)!,
              fromCountryCode: env.CJ_FROM_COUNTRY_CODE,
              isSandbox: env.STRIPE_TEST_MODE === "true" ? 1 : 0,
              items: lines.map((l) => ({ sku: l.supplierSku, quantity: l.quantity })),
            })),
          }));
          reference = str(data.orderId) ?? str(data.id) ?? str(data.orderNumber) ?? externalRef;
        } else {
          // Draft (confirm=0, no charge) in test mode. confirm=1 would be
          // live, which the gate above refuses in this build.
          const confirm = env.STRIPE_TEST_MODE === "true" ? 0 : 1;
          const data = obj(await printfulCall(env, `/orders?confirm=${confirm}`, {
            method: "POST",
            body: JSON.stringify(buildPrintfulOrderPayload({
              orderNumber, shipping,
              items: lines.map((l) => ({ syncVariantId: Number(l.supplierSku), quantity: l.quantity })),
            })),
          }));
          reference = (data.id != null ? String(data.id) : null) ?? str(data.external_id) ?? externalRef;
        }
        await service(env, `supplier_orders?id=eq.${attempt.id}`, { method: "PATCH",
          body: { status: "sent", supplier_order_reference: reference,
            responded_at: new Date().toISOString(),
            message: `supplier order placed via ${source}${env.STRIPE_TEST_MODE === "true" ? " (test mode: CJ sandbox / Printful draft, no real charge)" : ""}; total_cost_cents is an estimate` } });
        suppliers.push({ supplier: supplierName, status: "placed", reference,
          message: "supplier order placed" });
      } catch (e) {
        const message = safeErr(e);
        await service(env, `supplier_orders?id=eq.${attempt.id}`, { method: "PATCH",
          body: { status: "failed", responded_at: new Date().toISOString(),
            message: `supplier rejected/failed via ${source}: ${message}` } });
        suppliers.push({ supplier: supplierName, status: "failed", reference: externalRef, message });
      }
    }

    const failed = suppliers.filter((s) => s.status === "failed");
    if (!failed.length) {
      await service(env, `orders?id=eq.${orderId}&fulfillment_status=eq.approved`, { method: "PATCH",
        body: { fulfillment_status: "supplier_ordered", status: "supplier_ordered",
          updated_at: new Date().toISOString() } });
      await service(env, `fulfillment_exceptions?order_id=eq.${orderId}&status=eq.open`,
        { method: "PATCH", body: { status: "resolved", resolved_at: new Date().toISOString() } });
      await service(env, "order_events", { method: "POST", body: { order_id: orderId,
        event_type: "supplier_routed",
        message: "Your order is being prepared. Tracking will appear in your account once it ships." } });
      return { ...base, placed: true, suppliers, fulfillmentStatus: "supplier_ordered" };
    }
    const details = `Auto-fulfillment failed (${source}): `
      + failed.map((f) => `${f.supplier}: ${f.message}`).join(" | ")
      + (suppliers.some((s) => s.status !== "failed")
        ? " | succeeded suppliers will not be re-placed on retry" : "");
    await recordException(env, orderId, "supplier_rejected", details.slice(0, 1000));
    await markException(env, orderId, true);
    return { ...base, partial: suppliers.some((s) => s.status !== "failed"),
      blockers: failed.map((f) => `${f.supplier}: ${f.message}`),
      suppliers, fulfillmentStatus: "exception" };
  } catch (e) {
    const message = safeErr(e);
    if (claimed) {
      await recordException(env, orderId, "other",
        `Auto-fulfillment error (${source}): ${message}`).catch(() => null);
      await markException(env, orderId, true).catch(() => null);
    }
    return { ...base, blockers: [`auto-fulfillment error: ${message}`],
      fulfillmentStatus: claimed ? "exception" : undefined };
  }
}

/** Admin retry/manual trigger: orderId only, no per-order boolean gates. */
export async function autoFulfill(env: Env, req: Request) {
  const auth = await requireAdmin(env, req);
  if (auth.error) return auth.error;
  const body = obj(await req.json().catch(() => null));
  const orderId = str(body.orderId) ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(orderId)) return json({ error: "orderId required." }, 400);
  if (!serviceConfigured(env)) return json({ error: "Supabase service key missing." }, 503);
  const result = await fulfillPaidOrder(env, orderId, "admin_retry");
  const status = result.placed ? 200 : result.alreadyClaimed ? 409 : 422;
  return json({ ...result, autoBuy: autoBuyEnabled(env) }, status);
}
export async function adminRefund(env: Env, req: Request) {
  const auth = await requireAdmin(env, req);
  if (auth.error) return auth.error;
  if (!stripeStatus(env).enabled) return json({ error: "Stripe test mode not configured; refund refused." }, 503);
  const body = obj(await req.json().catch(() => null));
  const pi = str(body.paymentIntentId) ?? "";
  const amount = num(body.amountCents), captured = num(body.capturedCents), already = num(body.alreadyRefundedCents);
  if (!/^pi_[A-Za-z0-9_]+$/.test(pi)) return json({ error: "Valid Stripe payment intent id required." }, 400);
  if (body.adminApproved !== true) return json({ error: "Admin approval required — refunds are never automatic." }, 400);
  if (body.paymentVerified !== true) return json({ error: "Payment is not verified/captured." }, 400);
  if (!amount || !captured || already === null || amount <= 0 || amount > captured - already)
    return json({ error: "Refund amount exceeds remaining refundable amount." }, 400);
  const form = new URLSearchParams({ payment_intent: pi, amount: String(amount),
    reason: "requested_by_customer", "metadata[source]": "ned-spend-ploy", "metadata[mode]": "test" });
  const res = await fetch("https://api.stripe.com/v1/refunds", { method: "POST",
    headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`,
      "Content-Type": "application/x-www-form-urlencoded",
      "Idempotency-Key": `ned-refund-test-${pi}-${already}-${amount}` }, body: form });
  const refund = obj(await res.json().catch(() => ({})));
  if (!res.ok) return json({ error: "Refund refused by Stripe." }, 400);
  return json({ refundId: refund.id, status: refund.status, mode: "test" });
}
export const AUTOMATIONS = [
  { id: "supplier_import", mode: "manual_approval", blockedBy: "CJ_API_KEY + admin approve" },
  { id: "stock_sync", mode: "manual_approval", blockedBy: "CJ_API_KEY + service role" },
  { id: "smart_pricing", mode: "manual_approval", blockedBy: "verified cost + real-time freight" },
  { id: "order_routing", mode: "manual_approval", blockedBy: "Stripe test order + admin approval" },
  { id: "auto_buy", mode: "auto_when_enabled", blockedBy: "AUTO_BUY_ENABLED=true + approved fresh (<=24h) supplier offers with variant sku + CJ_LOGISTIC_NAME (CJ) + cash-flow controller: settled available business funds covering supplier total + CASH_RESERVE_CENTS, or written SUPPLIER_CREDIT_APPROVED terms; insufficient funds queue the order, personal money/cards never used; live auto-buy blocked in this build" },
  { id: "tracking_sync", mode: "manual_approval", blockedBy: "CJ tracking number on shipment + admin run" },
  { id: "returns", mode: "manual_approval", blockedBy: null },
  { id: "refunds", mode: "manual_approval", blockedBy: "Stripe test + admin approval" },
  { id: "emails", mode: "off", blockedBy: "email provider decision" },
];
