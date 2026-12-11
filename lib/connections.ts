// NED SPEND — connection status checklist (single source for admin +
// docs). Status is honest: "live" only where verified, everything else
// names exactly who/what unblocks it. No keys or secrets live here.

export type ConnectionStatus = "live" | "built_not_connected" | "pending_user" | "pending_supplier" | "not_started";

export interface ConnectionItem {
  name: string;
  status: ConnectionStatus;
  detail: string;
  unblockedBy: string;
}

export const CONNECTIONS: ConnectionItem[] = [
  { name: "Storefront (Vercel)", status: "live", detail: "ned-spend-web.vercel.app, deploys from GitHub main", unblockedBy: "—" },
  { name: "Database (Supabase ned-spend)", status: "live", detail: "Migrations 0001–0009 + seed applied/verified 2026-12-11 (Free plan: no scheduled backups); public config guard refuses secret keys", unblockedBy: "RLS matrix with customer/seller/admin test accounts in docs/RLS_TEST_PLAN.md" },
  { name: "Admin Control Room", status: "live", detail: "/admin/inventory, admin-role gated; import queue, outreach queue, connections, pricing, exceptions", unblockedBy: "Owner signs in with admin-role account" },
  { name: "Cart + checkout summary", status: "built_not_connected", detail: "Cart, address validation, Stripe test checkout session + webhook built; test vars in Vercel Preview/Development only (2026-12-11), checkout still blocked by unconfirmed stock", unblockedBy: "Confirmed-stock supplier product + webhook alignment (docs/CONNECT_EVERYTHING_2026-12-11.md)" },
  { name: "Payments (Stripe)", status: "pending_user", detail: "Activation submitted, dashboard live, $0, live payout bank missing; sandbox webhook points at production URL while test vars are Preview/Development only — webhook would 503 in production and preview is SSO-protected; SUPABASE_SERVICE_ROLE_KEY not in Vercel yet so webhook idempotency is in-memory only; live keys refused in code", unblockedBy: "Owner picks webhook route in docs/STRIPE_SETUP.md; add service-role key server-only in Vercel; confirm payout bank + business public support details" },
  { name: "Google sign-in", status: "built_not_connected", detail: "Button + OAuth callback built; provider not enabled in Supabase/Google yet", unblockedBy: "Owner follows docs/GOOGLE_LOGIN.md" },
  { name: "Supplier feeds / APIs", status: "pending_supplier", detail: "Importer, sync, selection, fulfillment engines built + tested dry-run; no live feed", unblockedBy: "Written photo/resale permission + feed credentials per supplier" },
  { name: "Automatic supplier purchasing", status: "built_not_connected", detail: "Decision layer tested; deliberately OFF until test orders, reconciliation, refunds proven", unblockedBy: "Test-order phase after Stripe + first approved supplier" },
  { name: "Tracking / carriers", status: "built_not_connected", detail: "Tracking validation + order timeline built; numbers entered from supplier updates", unblockedBy: "Supplier tracking feed or carrier account" },
  { name: "Email / SMS (Resend / Twilio)", status: "not_started", detail: "Notification templates + disabled outbox built; nothing sends", unblockedBy: "Owner accounts when order volume starts" },
  { name: "Custom domain", status: "pending_user", detail: "Running on free Vercel subdomain; no domain bought", unblockedBy: "Owner approval + purchase" },
  { name: "Design templates (Base44 / Framer / Ploy)", status: "built_not_connected", detail: "Base44 clone, Framer homepage and Ploy design (owner-approved look, ZIP uploaded) are design references only; live store engine is this app; Ploy sign-in/setup pending owner Google card", unblockedBy: "Owner signs in to Ploy (Nedspend689); export design, port into Next.js components per docs/PLOY_INTEGRATION.md — no Stripe/Supabase secrets in Ploy" },
];
