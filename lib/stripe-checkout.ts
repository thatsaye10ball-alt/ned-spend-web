// NED SPEND — Stripe test-mode checkout logic (pure, no secrets).
// Checkout is DISABLED unless ALL of: STRIPE_TEST_MODE=true,
// STRIPE_SECRET_KEY is a test key (sk_test_… or restricted
// rk_test_…), STRIPE_WEBHOOK_SECRET is set (whsec_…). Live keys
// (sk_live_… / rk_live_…) are refused outright in
// this build — live checkout needs a separate owner-approved change
// after test orders, refunds and reconciliation pass.
import { FLAT_SHIPPING_CENTS } from "./checkout-summary";

export interface StripeEnv { [k: string]: string | undefined }
export interface StripeConfigStatus {
  enabled: boolean;
  reasons: string[];
}
export function stripeConfigStatus(env: StripeEnv): StripeConfigStatus {
  const reasons: string[] = [];
  if (env.STRIPE_TEST_MODE !== "true") reasons.push("STRIPE_TEST_MODE is not true");
  const key = env.STRIPE_SECRET_KEY ?? "";
  if (!key) reasons.push("STRIPE_SECRET_KEY missing");
  else if (key.startsWith("sk_live_") || key.startsWith("rk_live_")) reasons.push("live key refused: test mode only");
  else if (!key.startsWith("sk_test_") && !key.startsWith("rk_test_")) reasons.push("STRIPE_SECRET_KEY is not a test key");
  const wh = env.STRIPE_WEBHOOK_SECRET ?? "";
  if (!wh) reasons.push("STRIPE_WEBHOOK_SECRET missing");
  else if (!wh.startsWith("whsec_")) reasons.push("STRIPE_WEBHOOK_SECRET malformed");
  const pk = env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? "";
  if (pk && !pk.startsWith("pk_test_")) reasons.push("publishable key is not a test key");
  return { enabled: reasons.length === 0, reasons };
}

export interface CatalogPrice {
  slug: string; name: string; priceCents: number;
  /** Payment requires fresh supplier-confirmed stock, never seed figures. */
  stockConfirmed?: boolean;
  availableStock?: number;
}
export interface RequestedItem { slug?: unknown; quantity?: unknown }
export interface ValidatedLine { slug: string; name: string; unitAmountCents: number; quantity: number }

/** Server-side price validation: client sends slugs+quantities ONLY.
 *  Any client-supplied price is ignored; prices come from the catalog. */
export function validateCheckoutItems(
  items: unknown,
  catalog: CatalogPrice[],
): { lines: ValidatedLine[]; errors: string[] } {
  const errors: string[] = [];
  if (!Array.isArray(items) || items.length === 0) return { lines: [], errors: ["Cart is empty."] };
  if (items.length > 50) return { lines: [], errors: ["Too many cart lines."] };
  const bySlug = new Map(catalog.map((p) => [p.slug, p]));
  const merged = new Map<string, number>();
  for (const raw of items as RequestedItem[]) {
    const slug = typeof raw?.slug === "string" ? raw.slug : "";
    const qty = typeof raw?.quantity === "number" ? raw.quantity : NaN;
    if (!bySlug.has(slug)) { errors.push(`Unknown product: ${slug || "(missing)"}`); continue; }
    if (!Number.isInteger(qty) || qty < 1 || qty > 99) { errors.push(`Invalid quantity for ${slug}.`); continue; }
    merged.set(slug, Math.min(99, (merged.get(slug) ?? 0) + qty));
  }
  const lines: ValidatedLine[] = [];
  for (const [slug, quantity] of merged) {
    const p = bySlug.get(slug)!;
    if (!Number.isInteger(p.priceCents) || p.priceCents <= 0) { errors.push(`Product ${slug} has no valid price.`); continue; }
    if (p.stockConfirmed !== true || !Number.isInteger(p.availableStock) || (p.availableStock ?? 0) <= 0) {
      errors.push(`Availability for ${p.name} is not confirmed yet — checkout is blocked until a supplier feed confirms stock.`);
      continue;
    }
    if (quantity > (p.availableStock as number)) {
      errors.push(`Only ${p.availableStock} confirmed in stock for ${p.name}.`);
      continue;
    }
    lines.push({ slug, name: p.name, unitAmountCents: p.priceCents, quantity });
  }
  if (lines.length === 0 && errors.length === 0) errors.push("Cart is empty.");
  return { lines, errors };
}

export function checkoutTotals(lines: ValidatedLine[]) {
  const subtotalCents = lines.reduce((s, l) => s + l.unitAmountCents * l.quantity, 0);
  const shippingCents = subtotalCents > 0 ? FLAT_SHIPPING_CENTS : 0;
  return { subtotalCents, shippingCents, totalCents: subtotalCents + shippingCents };
}

/** Stripe Checkout line_items from validated lines + flat shipping.
 *  Tax stays $0 until a tax provider is configured in Stripe Tax and
 *  enabled here deliberately — never invented. */
export function buildStripeLineItems(lines: ValidatedLine[]) {
  const items = lines.map((l) => ({
    quantity: l.quantity,
    price_data: {
      currency: "usd",
      unit_amount: l.unitAmountCents,
      product_data: { name: l.name, metadata: { slug: l.slug } },
    },
  }));
  const { shippingCents } = checkoutTotals(lines);
  if (shippingCents > 0) {
    items.push({
      quantity: 1,
      price_data: {
        currency: "usd",
        unit_amount: shippingCents,
        product_data: { name: "Shipping (flat estimate)", metadata: { slug: "shipping" } },
      },
    });
  }
  return items;
}

export function checkoutMetadata(lines: ValidatedLine[], customerUserId?: string | null): Record<string, string> {
  const { subtotalCents, shippingCents, totalCents } = checkoutTotals(lines);
  return {
    source: "ned-spend-web",
    mode: "test",
    items: lines.map((l) => `${l.slug}x${l.quantity}`).join(",").slice(0, 490),
    subtotal_cents: String(subtotalCents),
    shipping_cents: String(shippingCents),
    shipping_status: "flat_estimate_not_carrier_quote",
    tax_cents: "0",
    tax_status: "not_configured_test_only",
    total_cents: String(totalCents),
    ...(customerUserId ? { customer_user_id: customerUserId } : {}),
  };
}

/** Client retry key for Stripe session creation. Shape-checked only;
 *  Stripe deduplicates the create call for the same key+parameters. */
/** Success/cancel origin. Preview deployments must return to the
 *  preview URL the shopper is on, never to production just because
 *  NEXT_PUBLIC_SITE_URL points there (2026-12-11 alignment fix). */
export function checkoutOrigin(env: StripeEnv, requestUrl: string): string {
  const requestOrigin = new URL(requestUrl).origin;
  if (env.VERCEL_ENV === "preview" || env.VERCEL_ENV === "development") return requestOrigin;
  const configured = env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  if (configured) {
    try { return new URL(configured).origin; } catch { return requestOrigin; }
  }
  return requestOrigin;
}

export function validCheckoutIdempotencyKey(value: string | null): string | null {
  if (!value) return null;
  const clean = value.trim();
  return /^[A-Za-z0-9][A-Za-z0-9._:-]{15,127}$/.test(clean) ? clean : null;
}
