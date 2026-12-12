# Ploy front + backend — NED SPEND (2026-12-11)

Owner decision: **Ploy is the main store, keep Ploy free.** Ploy made
the design "perfect" (64 pages, private/unpublished, GA4
`G-EGTCL4SDCP` connected, Search Console connected with no site yet).
This Next.js app is the **backend engine behind Ploy**: catalog,
Stripe test checkout, orders, package tracking, returns, refunds,
admin, automations. Vercel/Base44/Framer are backup. No publish,
domain, payment, or live charge without owner approval. No secret
ever goes into Ploy.

## Why backend-behind-Ploy (free)
- Ploy in-app GitHub/Stripe/Supabase integrations are paid-plan
  locked, and Ploy's Stripe link only reads payments for reporting;
  Supabase there only drives data pages. Paying would not by itself
  create checkout/orders/tracking.
- GitHub **can** connect free via Ploy CLI: `ploy site code-sync init`
  / `ploy site git` (docs.ploy.ai/integrations/code-sync-github).
  Needs owner Ploy sign-in approval in browser/CLI. Backup branch
  only, never straight to `main`, never auto-deploy.
- Existing Stripe test + Supabase order engine here is $0 and already
  built/tested, so Ploy pages call its APIs instead.

## Backend APIs for the Ploy front
CORS: `ploy.ai` / `*.ploy.ai` only, plus exact origins in server env
`PLOY_FRONT_ORIGINS`. Auth = Supabase session + RLS. Retail data
only — supplier costs/names/margins never leave the backend.

| Endpoint | Auth | Purpose |
|---|---|---|
| `GET /api/health` | public | Connection status, no secret values |
| `GET /api/catalog` | public | Products, prices, authorized images, honest availability (`confirmed`/`checking`) |
| `POST /api/checkout/session` | public | Stripe **test** checkout; server-side prices, confirmed-stock gate, idempotency |
| `POST /api/stripe/webhook` | Stripe signature | Payment events, durable idempotency, live events refused in test mode |
| `GET /api/orders` | customer | Own orders |
| `GET /api/orders/[id]` | customer | Order detail + package tracking (carrier, number, https link, timeline, returns) |
| `POST /api/returns` | customer | Open return, always `pending_review`, no auto-refund |
| `GET /api/admin/overview` | admin | Counts + connection checklist |
| `GET/POST /api/admin/automations` | admin | Automation registry; POST = dry-run plan, executes nothing |
| `POST /api/admin/refunds` | admin | Stripe test refund, approval + verified + cap |

## Automations (lib/automations.ts)
Supplier import (draft-only, admin approve, photo permission),
stock sync (stale = checking, checkout blocked), smart pricing
(35% floor), order routing (payment-verified only, exception
queue), **auto-buy OFF** until test orders + reconciliation +
refunds pass AND owner enables, tracking sync (validated numbers,
https links), returns (manual review), refunds (admin, test),
emails/SMS (off until provider), analytics (Ploy GA4), supplier
reply checks every 30 min on Nedspend689 (business only).

## Connect plan, in order
1. Owner: Ploy CLI GitHub free connect for backup (sign-in approval).
2. Point Ploy catalog/cart/account pages at backend APIs above
   (preview first; Ploy unpublished until owner says publish).
3. Stripe test alignment: test vars to Production approved
   2026-12-11 (secret + webhook done; publishable + service-role
   still to finish in Vercel, server-only, never chat), redeploy.
4. First confirmed-stock product: Kole activation → feed/photo
   permission → import draft → approve → fresh sync.
5. Test order 4242 → webhook → routing dry-run → tracking →
   return → refund → reconciliation. Only then discuss auto-buy
   enable and live money (payout bank, public support details,
   domain, tax/shipping, legal — docs/GO_LIVE_CHECKLIST.md).

## Supplier APIs -> Ploy (draft import)
Adapters in `lib/supplier-apis.ts` for Kole Imports, Printful,
CJdropshipping, TopDawg, Doba, Wholesale2B. Admin status:
`GET /api/admin/suppliers` (env var names only). 208 draft candidates
(200 audited + 8 Kole). Normalization keeps unknown cost/shipping/
stock null; permission, fresh-stock (24h), 35% margin, and admin
approval gates all block publish/checkout. Paid orders become manual
supplier-order drafts only; tracking URLs https-only. Auto-buy OFF,
no live supplier purchasing. Credentials are owner-entered in Vercel
server env only — never Ploy, never chat.

## Ploy cart carry-over -> backend checkout (2026-12-11)
Ploy cart and Buy now link to
`/checkout?source=ploy&cart=slug:qty,slug:qty` (slugs + quantities
only, no prices/personal data). Backend `lib/cart-transfer.ts`
validates (slug format, qty clamped 1-99, max 50 lines, malformed
lines dropped), replaces the stored backend cart once, shows a
"brought over" notice, and strips the params from the URL so refresh
never re-applies. Prices re-resolve from the backend catalog; the
Stripe session endpoint re-validates price/stock server-side.
Unknown/demo slugs warn at checkout instead of silently dropping.
CORS allows ploy.ai, *.ploy.ai, and the exact Ploy site origin
my-site-1e23c710.ploy.build (never all *.ploy.build tenants);
extra origins via PLOY_FRONT_ORIGINS.
