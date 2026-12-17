import type { APIRoute } from "astro";
import { serverEnv, json, stripeStatus, supabaseConfigured, serviceConfigured, cjConfigured, printfulConfigured, koleConfigured, eproloConfigured, autoBuyEnabled } from "@/lib/server/api";
export const prerender = false;
export const GET: APIRoute = ({ locals }) => {
  const env = serverEnv(locals);
  return json({ ok: true, site: "ploy", stripeTestCheckout: stripeStatus(env).enabled,
    livePayments: false, supabaseConfigured: supabaseConfigured(env),
    orderCreationConfigured: serviceConfigured(env), cjApiConfigured: cjConfigured(env), printfulApiConfigured: printfulConfigured(env), koleApiConfigured: koleConfigured(env), eproloApiConfigured: eproloConfigured(env), autoBuy: autoBuyEnabled(env),
    endpoints: ["/api/catalog", "/api/checkout/session", "/api/stripe/webhook", "/api/orders", "/api/orders/[id]", "/api/returns", "/api/admin/suppliers/cj/import", "/api/admin/suppliers/cj/sync", "/api/admin/suppliers/cj/tracking-sync", "/api/admin/orders/tracking", "/api/admin/suppliers/printful/import", "/api/admin/suppliers/kole/import", "/api/admin/orders", "/api/admin/orders/auto-fulfill", "/api/admin/products/approve", "/api/admin/refunds", "/api/admin/automations"] });
};
