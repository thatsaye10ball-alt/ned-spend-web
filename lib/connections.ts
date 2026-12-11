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
  { name: "Database (Supabase ned-spend)", status: "live", detail: "Migrations 0001–0007 + seed live; catalog reads server-side; supplier costs denied to visitors", unblockedBy: "RLS account tests need customer/seller/admin test accounts" },
  { name: "Admin Control Room", status: "live", detail: "/admin/inventory, admin-role gated; import queue, outreach queue, connections, pricing, exceptions", unblockedBy: "Owner signs in with admin-role account" },
  { name: "Cart + checkout summary", status: "built_not_connected", detail: "Cart, address validation, order-draft routing tested; payment step visibly disabled", unblockedBy: "Stripe (below)" },
  { name: "Payments (Stripe)", status: "pending_user", detail: "No account/keys connected; no charge possible; checkout hard-stops honestly", unblockedBy: "Owner creates/approves Stripe account, keys entered in dashboards only" },
  { name: "Google sign-in", status: "built_not_connected", detail: "Button + OAuth callback built; provider not enabled in Supabase/Google yet", unblockedBy: "Owner follows docs/GOOGLE_LOGIN.md" },
  { name: "Supplier feeds / APIs", status: "pending_supplier", detail: "Importer, sync, selection, fulfillment engines built + tested dry-run; no live feed", unblockedBy: "Written photo/resale permission + feed credentials per supplier" },
  { name: "Automatic supplier purchasing", status: "built_not_connected", detail: "Decision layer tested; deliberately OFF until test orders, reconciliation, refunds proven", unblockedBy: "Test-order phase after Stripe + first approved supplier" },
  { name: "Tracking / carriers", status: "built_not_connected", detail: "Tracking validation + order timeline built; numbers entered from supplier updates", unblockedBy: "Supplier tracking feed or carrier account" },
  { name: "Email / SMS (Resend / Twilio)", status: "not_started", detail: "Notification templates + disabled outbox built; nothing sends", unblockedBy: "Owner accounts when order volume starts" },
  { name: "Custom domain", status: "pending_user", detail: "Running on free Vercel subdomain; no domain bought", unblockedBy: "Owner approval + purchase" },
  { name: "Design templates (Base44 / Framer)", status: "live", detail: "Base44 Uni-Form Works clone + Framer homepage are design references; live store engine is this app", unblockedBy: "Port preferred elements; credits renew free" },
];
