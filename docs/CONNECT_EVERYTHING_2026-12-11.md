# Connect everything — audit 2026-12-11 (local/preview only)

No live push, no charges, no secrets handled. Verified in code +
Supabase anon read + records from 2026-12-11 setup sessions.

## Stripe test vars vs preview — MISALIGNED (fix before test checkout)
Saved in Vercel **Preview + Development only**, none in Production:
`STRIPE_TEST_MODE`, `STRIPE_SECRET_KEY` (restricted `rk_test_`),
`NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET`.
- Sandbox webhook destination points at the **production** URL
  (`https://ned-spend-web.vercel.app/api/stripe/webhook`). Production
  has no test vars, so the webhook route answers 503 there.
- The preview deployment is **SSO-protected** (302 to Vercel login),
  so Stripe cannot POST a webhook to the preview URL either.
- `SUPABASE_SERVICE_ROLE_KEY` is **not** in Vercel yet: webhook
  idempotency falls back to in-memory (resets per instance) instead
  of the durable `stripe_webhook_events` table (migration 0009).
- Webhook events configured: 4 (`checkout.session.completed`,
  `payment_intent.succeeded`, `payment_intent.payment_failed`,
  `charge.refunded`). Code also classifies async/expired session
  events; add `checkout.session.async_payment_succeeded`,
  `checkout.session.async_payment_failed`, `checkout.session.expired`
  when the destination is fixed.
- Fixed in code this pass: checkout success/cancel now return to the
  preview origin on preview deployments instead of production
  (`checkoutOrigin` in `lib/stripe-checkout.ts`, tested).

Pick ONE webhook route (owner decision):
- **A (recommended for test):** add the same 4 TEST vars to Vercel
  Production + redeploy. Code refuses live keys, stock gate still
  blocks real orders, webhook URL already correct. This touches the
  live deployment config — needs explicit owner OK ("no live while
  fixing" rule).
- **B:** turn off Vercel deployment protection for preview, point a
  second sandbox webhook at the preview branch URL, put that
  destination's signing secret in Preview env. Preview becomes
  publicly viewable.
- **C:** Stripe CLI `stripe listen --forward-to localhost:3000/api/stripe/webhook`
  for a local-only test (owner machine, test keys in `.env.local`).

## Supabase — connected, catalog is seed-only
- Project `ned-spend`, migrations 0001–0009 applied/verified.
- Anon read 2026-12-11: 6 active seed products, **0 product_images**,
  availability **0 for every product** (seed offers stale >24h).
- Consequence: checkout test is blocked by design — no product has
  fresh confirmed stock. Do not fake stock.
- Still open: RLS matrix with customer/seller/admin test accounts,
  Google provider enablement, Free plan = no backups decision,
  service-role key into Vercel (server-only) for durable webhook
  idempotency + importer live mode.

## Supplier feed readiness — importer ready, no live feed
- CSV importer + sync worker built, dry-run default, tests pass.
  Importer never creates products/suppliers from a feed row.
- Kole Imports: free dropship registration submitted, **pending
  verification**; feed/API/tracking/photo permission unverified
  until activation. Stop before reseller-license/agreement step.
- Printful: free account, full REST API exists, **no token created**
  (owner approves token creation; token goes in Vercel env only).
- CJ/Wholesale2B/TopDawg/Doba: photo/resale/feed answers pending or
  paid-tier. 200 candidates draft-only, 0 publish-ready.
- First confirmed-stock product path: Kole activation → feed audit →
  written photo permission → import 1 product draft → approve →
  fresh sync → that product unlocks the Stripe test checkout.

## Ploy — design source, setup pending sign-in
See `docs/PLOY_INTEGRATION.md`. Owner approved the Ploy look; ZIP
uploaded. No API keys/secrets go into Ploy; design ports into
Next.js components and ships via preview branch eyeball first.

## Checkout test readiness — blockers in order
1. Webhook route decision A/B/C above (owner).
2. `SUPABASE_SERVICE_ROLE_KEY` in Vercel server-only (owner, from
   Supabase Settings → API; never chat).
3. One product with fresh confirmed stock + authorized photo
   (supplier activation/permission, above).
4. Admin-role account confirmed for refund test endpoint.
5. Then: 4242 test card, success/cancel, webhook 200, duplicate
   resend = `duplicate:true`, refund test, reconciliation.
Live money additionally: payout bank, business public support
details, domain, tax/shipping real rates, legal/entity — see
`docs/GO_LIVE_CHECKLIST.md`.
