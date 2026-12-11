// NED SPEND — checkout order-draft path (pure, client-safe, no costs).
// Prepares and validates everything an order needs BEFORE payment:
// lines, quantities, address, totals. It deliberately cannot place an
// order: status is always "payment_disabled" until Stripe is connected
// and payment is verified server-side. Supplier routing/costs stay in
// lib/order-engine.ts (server/admin only).

import { buildCheckoutSummary, type CheckoutLine } from "./checkout-summary";

export interface ShippingAddress {
  name: string; line1: string; line2?: string;
  city: string; state: string; postalCode: string; country?: string;
}

export interface OrderDraftResult {
  status: "payment_disabled" | "invalid";
  errors: string[];
  itemCount: number;
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  /** Human reference for the prepared draft — NOT an order number. */
  draftReference: string | null;
}

export function validateAddress(a: ShippingAddress): string[] {
  const errors: string[] = [];
  if (!a.name.trim()) errors.push("Full name is required.");
  if (!a.line1.trim()) errors.push("Street address is required.");
  if (!a.city.trim()) errors.push("City is required.");
  if (!a.state.trim()) errors.push("State is required.");
  else if (!/^[A-Za-z]{2}$/.test(a.state.trim())) errors.push("State must be the 2-letter code (e.g. CA).");
  if (!a.postalCode.trim()) errors.push("ZIP / postal code is required.");
  else if (!/^\d{5}(-\d{4})?$/.test(a.postalCode.trim())) errors.push("ZIP must be 5 digits (or ZIP+4). US shipping only at launch.");
  if (a.country && a.country !== "US") errors.push("US shipping only at launch.");
  return errors;
}

export function prepareOrderDraft(
  lines: CheckoutLine[],
  address: ShippingAddress,
  now: Date = new Date(),
): OrderDraftResult {
  const errors = validateAddress(address);
  if (lines.some((l) => !Number.isInteger(l.quantity) || l.quantity < 0 || l.quantity > 99)) errors.push("Cart quantities must be whole numbers up to 99.");
  if (lines.some((l) => !(l.priceCents > 0))) errors.push("A cart item has no valid price — remove it and try again.");
  const clean = lines.filter((l) => l.quantity > 0 && l.priceCents > 0);
  if (clean.length === 0) errors.push("Your cart is empty.");
  const summary = buildCheckoutSummary(clean);
  if (errors.length > 0) {
    return { status: "invalid", errors, itemCount: summary.itemCount,
      subtotalCents: summary.subtotalCents, shippingCents: summary.shippingCents,
      totalCents: summary.totalCents, draftReference: null };
  }
  const stamp = now.toISOString().replace(/[^0-9]/g, "").slice(0, 14);
  return { status: "payment_disabled", errors: [], itemCount: summary.itemCount,
    subtotalCents: summary.subtotalCents, shippingCents: summary.shippingCents,
    totalCents: summary.totalCents, draftReference: `DRAFT-${stamp}` };
}
