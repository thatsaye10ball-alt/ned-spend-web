// NED SPEND automations registry + safeguard gate (2026-12-11).
// Every automation is registered here with its mode and blockers.
// Hard rules (owner): manual approval first; automatic supplier
// purchasing (auto-buy) stays OFF until test orders, reconciliation
// and refund handling pass AND the owner enables it. Nothing here
// spends money, publishes, or sends email by itself — engines are
// dry-run/decision layers until their connector is approved.

export type AutomationMode = "off" | "manual_approval" | "auto";
export interface Automation {
  id: string; name: string; mode: AutomationMode;
  engine: string; trigger: string; safeguards: string[];
  blockedBy: string | null;
}
export const AUTOMATIONS: Automation[] = [
  { id: "supplier_import", name: "Supplier catalog import", mode: "manual_approval", engine: "lib/feed-import.ts + scripts/import-products.ts (dry-run default)", trigger: "Supplier feed/API/CSV arrival", safeguards: ["Draft-only import", "Admin approves before publish", "Written photo/resale permission required", "No scraping"], blockedBy: "CJ_API_KEY in Vercel backend env + SUPABASE_SERVICE_ROLE_KEY; CJ photo/resale permission confirmed by ticket" },
  { id: "stock_sync", name: "Stock / inventory sync", mode: "manual_approval", engine: "scripts/sync-suppliers.ts + product_availability view", trigger: "Scheduled sync / supplier update", safeguards: ["Stale stock (>24h) = Availability checking, checkout blocked", "Never sell unconfirmed stock"], blockedBy: "CJ_API_KEY in Vercel backend env (US-variant stock sync)" },
  { id: "smart_pricing", name: "Smart pricing", mode: "manual_approval", engine: "lib/smart-pricing.ts", trigger: "Supplier cost/shipping change", safeguards: ["35% margin floor, never below", "Missing/stale cost = no publish", "Admin approves price changes"], blockedBy: "CJ cost + real-time freight per product (freight never cached)" },
  { id: "order_routing", name: "Order routing to supplier", mode: "manual_approval", engine: "lib/order-engine.ts + lib/supplier-selection.ts", trigger: "Payment verified (Stripe webhook)", safeguards: ["No supplier order before payment verified", "Best supplier by cost/stock/delivery/reliability, not cheapest only", "Exception queue, no silent failure"], blockedBy: "Migration 0011 applied + SUPABASE_SERVICE_ROLE_KEY + Stripe test order; routing is manual-approval draft only" },
  { id: "auto_buy", name: "Automatic supplier purchasing", mode: "off", engine: "lib/fulfillment.ts (dry-run, idempotent)", trigger: "Routed paid order", safeguards: ["OFF until test orders + reconciliation + refunds pass", "Owner must explicitly enable", "Idempotency keys, no double order on repeated webhook"], blockedBy: "Test-order phase; owner enable decision" },
  { id: "tracking_sync", name: "Package tracking sync", mode: "manual_approval", engine: "lib/tracking.ts + shipments/order_events", trigger: "Supplier tracking update / carrier event", safeguards: ["Tracking number format validated per carrier", "https tracking links only", "Unknown status never guessed"], blockedBy: "CJ_API_KEY + first approved CJ order tracking number" },
  { id: "returns", name: "Returns intake", mode: "manual_approval", engine: "POST /api/returns + returns table", trigger: "Customer return request", safeguards: ["Always pending_review", "Admin approves/rejects", "No automatic refund"], blockedBy: null },
  { id: "refunds", name: "Refunds", mode: "manual_approval", engine: "POST /api/admin/refunds (Stripe test only)", trigger: "Admin-approved return", safeguards: ["Admin role + explicit approval + verified payment", "Remaining-amount cap", "Live keys refused in test mode", "Deterministic idempotency"], blockedBy: "Stripe test order + signed-in admin role; refund reconciliation via charge.refunded webhook" },
  { id: "emails", name: "Customer emails / SMS", mode: "off", engine: "lib/notifications.ts (templates + disabled outbox)", trigger: "Order/tracking/return events", safeguards: ["Nothing sends until provider connected", "Business-only sender identity"], blockedBy: "Owner Resend/Twilio account decision" },
  { id: "analytics", name: "Analytics", mode: "auto", engine: "Ploy GA4 (G-EGTCL4SDCP) + lib/analytics.ts", trigger: "Page/cart/checkout events", safeguards: ["No personal info in events", "Revenue vs profit kept separate in admin"], blockedBy: "Ploy Starter sync/publish of current catalog (owner purchase decision)" },
  { id: "supplier_outreach", name: "Supplier reply checks", mode: "auto", engine: "30-min Nedspend689 Gmail check (scheduled)", trigger: "Every 30 minutes", safeguards: ["Supplier mail only", "Business only, no personal info", "No paid plans/orders/agreements without owner"], blockedBy: "Nedspend689 Gmail sign-in by owner (signed out at last check)" },
];

export interface AutoBuyGate {
  testOrdersPassed: boolean; reconciliationPassed: boolean;
  refundsPassed: boolean; ownerEnabled: boolean;
}
/** Auto-buy may run only when every gate is true. Default: all false. */
export function autoBuyAllowed(gate: Partial<AutoBuyGate> = {}): boolean {
  return gate.testOrdersPassed === true && gate.reconciliationPassed === true
    && gate.refundsPassed === true && gate.ownerEnabled === true;
}
export function automationStatus(gate: Partial<AutoBuyGate> = {}) {
  return AUTOMATIONS.map((a) => ({
    ...a,
    effectiveMode: a.id === "auto_buy" && !autoBuyAllowed(gate) ? "off" as const : a.mode,
  }));
}
/** Dry-run plan for an event: which automations would act, which wait
 *  for manual approval, which are blocked. Executes nothing. */
export function planAutomation(event: string, gate: Partial<AutoBuyGate> = {}) {
  const relevant: Record<string, string[]> = {
    supplier_feed: ["supplier_import", "stock_sync", "smart_pricing"],
    payment_verified: ["order_routing", "auto_buy", "emails", "analytics"],
    tracking_update: ["tracking_sync", "emails"],
    return_requested: ["returns", "emails"],
    return_approved: ["refunds", "emails"],
  };
  const ids = relevant[event] ?? [];
  return automationStatus(gate).filter((a) => ids.includes(a.id)).map((a) => ({
    id: a.id, mode: a.effectiveMode, blockedBy: a.blockedBy,
    action: a.effectiveMode === "off" ? "held_off"
      : a.blockedBy ? "blocked"
      : a.effectiveMode === "manual_approval" ? "awaiting_admin_approval" : "would_run",
  }));
}
