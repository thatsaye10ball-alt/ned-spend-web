# NED SPEND — pre-Ploy-purchase completion order (2026-12-12)

CJ permission is confirmed (ticket T202612120129242671, replied
2026-12-11 18:33 PST): resale + API images/descriptions/data allowed,
brand/trademark/portrait check per product, freight real-time per
order (never cached), US-variant stock ships US else China fallback.

## Done in code (backend live main)
- CJ API 2.0 adapter `lib/cj-api.ts`: token exchange from `CJ_API_KEY`
  (server-only), product list/detail, US inventory, real-time freight,
  tracking normalize, order **draft** builder. No CJ order placement,
  no auto-buy.
- Admin CJ import `POST /api/admin/suppliers/cj/import`
  (`{pids:[...]}`, dry-run default; `dryRun:false` writes draft
  product + unapproved offer + authorized images).
- Admin publish gate `POST /api/admin/products/approve`
  (`{slug, freightCents, priceCents?}`): authorized image + fresh
  stock >0 + cost/freight + 35% margin floor, else 422 blockers.
- Stripe test checkout: server prices, confirmed-stock gate,
  idempotency, signed-in user/email metadata, live keys refused.
- Stripe webhook: signature, live refused, durable claim, paid
  session creates order+items+payment/order events+shipment exactly
  once, reconciliation mismatch = `payment_review`, refund/failed/
  expired reconcile. Paid/refund events 503 until order recording is
  configured so Stripe retries instead of losing them.
- Returns `pending_review`, refunds admin+verified+cap+idempotent
  (test only), tracking https/validated, automations registry with
  truthful blockers, auto-buy OFF.
- Health reports booleans only: `stripeTestCheckout`,
  `cjApiConfigured`, `orderCreationConfigured`, `autoBuy:false`,
  `livePayments:false`.

## Remaining, in order (dashboard / user-only)
1. Supabase SQL Editor: apply `supabase/migrations/0011_stripe_order_creation.sql`,
   run its verify query. (0010 mass-import staging still optional/draft.)
2. Vercel Production env (never chat): `SUPABASE_SERVICE_ROLE_KEY`
   (server-only), `CJ_API_KEY` (from CJ API page, key named
   "Ploy Custom Website"), confirm `STRIPE_TEST_MODE=true`, test
   secret, `STRIPE_WEBHOOK_SECRET`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`
   are Production-scoped. Redeploy.
3. Confirm an admin-role profile exists for the owner account
   (profiles.role='admin'); test customer/seller/admin RLS.
4. Stripe test webhook endpoint events: checkout.session.completed,
   async_payment_succeeded/failed, expired, payment_intent.succeeded/
   payment_failed, charge.refunded, refund.created/updated.
5. CJ dry-run import pilot pids → draft write → real-time freight →
   admin approve first US-stock products → catalog shows confirmed.
6. Stripe 4242 test order → webhook order created once → duplicate
   resend duplicate → return request → admin test refund →
   charge.refunded reconciliation → tracking dry-run.
7. Only then buy Ploy Starter $50/mo, Code Sync push, publish,
   verify live Ploy catalog/checkout/tracking. Not Pro.
8. Before real money: Stripe live payout bank, public support
   details, live keys in a separate owner-approved change, tax/
   shipping/legal, domain. Auto-buy enable is a separate decision
   after test order + reconciliation + refunds pass.
