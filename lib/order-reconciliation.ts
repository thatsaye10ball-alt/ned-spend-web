// NED SPEND — Stripe checkout reconciliation (pure).
// Webhook order creation trusts only signed Stripe session fields +
// server-written metadata, and flags any total/item mismatch for
// manual review instead of routing it to a supplier.
export interface CheckoutLineRef { slug: string; quantity: number }
export function parseCheckoutItemsMetadata(value: unknown): CheckoutLineRef[] {
  if (typeof value !== "string") return [];
  const out: CheckoutLineRef[] = [];
  for (const part of value.split(",")) {
    const m = part.trim().match(/^([a-z0-9][a-z0-9-]{0,120})x(\d{1,2})$/);
    if (!m) continue;
    const quantity = Number(m[2]);
    if (quantity >= 1 && quantity <= 99) out.push({ slug: m[1], quantity });
  }
  return out;
}
const intMeta = (v: unknown): number | null => {
  const n = typeof v === "string" ? Number(v) : typeof v === "number" ? v : NaN;
  return Number.isInteger(n) && n >= 0 ? n : null;
};
export interface SessionReconciliation {
  ok: boolean; errors: string[]; items: CheckoutLineRef[];
  subtotalCents: number | null; shippingCents: number | null;
  taxCents: number | null; totalCents: number | null;
}
export function reconcileCheckoutSession(session: {
  amount_total?: unknown; currency?: unknown; metadata?: Record<string, unknown> | null;
}): SessionReconciliation {
  const md = session.metadata ?? {};
  const items = parseCheckoutItemsMetadata(md.items);
  const subtotalCents = intMeta(md.subtotal_cents);
  const shippingCents = intMeta(md.shipping_cents);
  const taxCents = intMeta(md.tax_cents);
  const totalCents = intMeta(md.total_cents);
  const amountTotal = intMeta(session.amount_total);
  const errors: string[] = [];
  if (!items.length) errors.push("checkout items metadata missing/invalid");
  if (subtotalCents === null || shippingCents === null || taxCents === null || totalCents === null)
    errors.push("checkout totals metadata missing/invalid");
  else if (subtotalCents + shippingCents + taxCents !== totalCents)
    errors.push("metadata totals do not add up");
  if (amountTotal === null) errors.push("Stripe amount_total missing");
  else if (totalCents !== null && amountTotal !== totalCents)
    errors.push("Stripe amount_total does not match server metadata total");
  if (typeof session.currency === "string" && session.currency.toLowerCase() !== "usd")
    errors.push("unexpected currency");
  if (md.mode !== "test") errors.push("checkout mode is not test");
  return { ok: errors.length === 0, errors, items, subtotalCents, shippingCents, taxCents, totalCents };
}
export function orderNumberForSession(sessionId: string): string {
  return `NED-${sessionId.replace(/[^A-Za-z0-9]/g, "").slice(-12).toUpperCase()}`;
}
