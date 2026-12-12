// Supplier/people API adapters -> Ploy via backend (2026-12-11).
// SERVER/ADMIN ONLY. No credentials here: env var NAMES only, values
// live in Vercel server env. Every import is DRAFT, every order is a
// manual-approval draft, auto-buy/live purchasing is OFF. Products
// reach Ploy only through backend /api/catalog after admin approval,
// written photo+resale permission, fresh stock, and 35% margin floor.
import { evaluateCandidate, type SupplierCandidate } from "./supplier-candidates";
import { computeRetailPrice } from "./smart-pricing";
import { autoBuyAllowed } from "./automations";

export type SupplierId = "kole" | "printful" | "cj" | "topdawg" | "doba" | "wholesale2b";
export interface SupplierApi {
  id: SupplierId; name: string; feed: string; envVars: string[];
  photoPermission: "confirmed_terms" | "pending" | "unconfirmed";
  resalePermission: "confirmed_terms" | "pending" | "unconfirmed";
  orderMode: "manual_draft_only"; tracking: string; blocker: string;
}
export const SUPPLIER_APIS: SupplierApi[] = [
  { id: "kole", name: "Kole Imports", feed: "Free dropship feed + API (daily inventory) after account verification", envVars: ["KOLE_API_KEY"], photoPermission: "unconfirmed", resalePermission: "pending", orderMode: "manual_draft_only", tracking: "Portal/API tracking after activation", blocker: "Account verification + written photo permission" },
  { id: "printful", name: "Printful", feed: "REST API private token (free, no token created yet)", envVars: ["PRINTFUL_API_TOKEN"], photoPermission: "pending", resalePermission: "pending", orderMode: "manual_draft_only", tracking: "API shipment/tracking webhooks", blocker: "Owner creates token in dashboard; artwork/mockup permission" },
  { id: "cj", name: "CJdropshipping", feed: "Custom-website API confirmed by CJ ticket T202612120129242671 (2026-12-11): product sync, inventory/price, order creation, fulfillment, tracking; freight rates real-time per order, never cached", envVars: ["CJ_API_KEY", "CJ_API_SECRET"], photoPermission: "confirmed_terms", resalePermission: "confirmed_terms", orderMode: "manual_draft_only", tracking: "CJ API fulfillment/tracking after approved order", blocker: "CJ API key secure transfer into backend env; per-product brand/trademark check, US-variant stock, shipping and 35% margin gates" },
  { id: "topdawg", name: "TopDawg", feed: "CSV paid tiers / API Premier (not bought)", envVars: ["TOPDAWG_API_KEY"], photoPermission: "confirmed_terms", resalePermission: "confirmed_terms", orderMode: "manual_draft_only", tracking: "Per-supplier tracking, verify per product", blocker: "Per-product shipping/MAP; paid feed decision" },
  { id: "doba", name: "Doba", feed: "CSV Basic+ / API Standard+ (not bought)", envVars: ["DOBA_API_KEY"], photoPermission: "confirmed_terms", resalePermission: "confirmed_terms", orderMode: "manual_draft_only", tracking: "Doba order tracking on paid tier", blocker: "Hidden wholesale on free; paid feed decision" },
  { id: "wholesale2b", name: "Wholesale2B", feed: "CSV/XML/API data plan (not bought)", envVars: ["WHOLESALE2B_API_KEY"], photoPermission: "pending", resalePermission: "pending", orderMode: "manual_draft_only", tracking: "Order/tracking in account", blocker: "Image use only ordered products; paid data plan decision" },
];
export function supplierApiStatus(env: Record<string,string|undefined> = process.env) {
  return SUPPLIER_APIS.map(s => ({ ...s, configured: s.envVars.every(v => Boolean(env[v])), autoBuy: false, publishMode: "draft_only" as const }));
}
/** Normalize any supplier payload row to a DRAFT candidate. Unknown
 *  money/stock stays null — never guessed. Images are references only
 *  and stay unpublished until permission flags are confirmed. */
export function normalizeSupplierProduct(id: SupplierId, row: Record<string, unknown>): SupplierCandidate & { status: "draft"; imageUrl: string | null } {
  const api = SUPPLIER_APIS.find(s => s.id === id)!;
  const cents = (v: unknown) => typeof v === "number" && Number.isFinite(v) ? Math.round(v * (v < 1000 ? 100 : 1)) : null;
  const int = (v: unknown) => typeof v === "number" && Number.isFinite(v) ? Math.trunc(v) : null;
  const str = (v: unknown) => typeof v === "string" && v.trim() ? v.trim() : undefined;
  return {
    name: str(row.name) ?? str(row.title) ?? "Untitled supplier product",
    supplier: api.name, supplierSku: str(row.sku) ?? str(row.id),
    category: str(row.category),
    wholesaleCents: cents(row.wholesaleCents ?? row.cost ?? row.price),
    shippingCents: cents(row.shippingCents ?? row.shipping),
    warehouse: str(row.warehouse), deliveryDaysMin: int(row.deliveryDaysMin),
    deliveryDaysMax: int(row.deliveryDaysMax), stockQuantity: int(row.stock ?? row.stockQuantity),
    retailCents: cents(row.retailCents ?? row.retail),
    photoPermissionConfirmed: api.photoPermission === "confirmed_terms",
    resalePermissionConfirmed: api.resalePermission === "confirmed_terms",
    status: "draft",
    imageUrl: typeof row.imageUrl === "string" && row.imageUrl.startsWith("https://") ? row.imageUrl : null,
  };
}
export function draftImportPlan(candidates: SupplierCandidate[], syncedAt: string | null = null, now = Date.now()) {
  const fresh = syncedAt !== null && now - Date.parse(syncedAt) <= 24 * 3600_000;
  return candidates.map(c => {
    const ev = evaluateCandidate(c);
    const suggestedRetailCents = c.wholesaleCents != null && c.shippingCents != null
      ? computeRetailPrice({ costCents: c.wholesaleCents, shippingCents: c.shippingCents }).priceCents : null;
    return { name: c.name, supplier: c.supplier, status: "draft" as const, publishReady: false,
      verdict: ev.verdict, marginPercent: ev.marginPercent, suggestedRetailCents,
      stockState: fresh && (c.stockQuantity ?? 0) > 0 ? "confirmed" : "checking",
      blockers: [...ev.reasons, ...(fresh ? [] : ["stock sync stale/unknown — checkout blocked"]), "admin approval required"] };
  });
}
/** Order automation: payment-verified orders become manual drafts.
 *  This never calls a supplier and never buys. */
export function supplierOrderDraft(input: { orderId: string; paymentVerified: boolean; supplier: string }) {
  return { orderId: input.orderId, supplier: input.supplier,
    action: input.paymentVerified ? "awaiting_admin_approval" : "held_payment_unverified",
    autoBuyAllowed: autoBuyAllowed(), supplierOrderPlaced: false };
}
export function normalizeTracking(input: { carrier?: string; trackingNumber?: string; trackingUrl?: string; status?: string }) {
  const url = input.trackingUrl?.startsWith("https://") ? input.trackingUrl : null;
  return { carrier: input.carrier ?? null, trackingNumber: input.trackingNumber ?? null,
    trackingUrl: url, status: input.status ?? "unknown", guessed: false };
}
