# Stripe setup — NED SPEND (test mode first)

Status 2026-12-11: Stripe account activation **submitted by owner**,
dashboard live ($0 balance). Confirm before real orders: payout bank
account (Settings → Payouts) and public/customer-facing support
details (Settings → Business/Public details — replace personal
support phone/address with business contact if desired). Radar
Standard ($0.05/screened transaction) and tax calculation were
enabled during onboarding; climate off.

Code is ready and **checkout stays disabled** until test env vars are
set. Live keys are refused by the code in this build.

Update 2026-12-11: the 4 test vars were saved in Vercel **Preview +
Development only** (no Production, no deploy). The sandbox webhook
destination points at the production URL, which has no test vars
(webhook = 503 there), and preview is SSO-protected so Stripe cannot
reach a preview webhook. `SUPABASE_SERVICE_ROLE_KEY` is not in Vercel
yet (webhook idempotency in-memory only). Full audit + the three
webhook route options: `docs/CONNECT_EVERYTHING_2026-12-11.md`.
Step 3 below (Production vars) is route A and needs explicit owner
OK under the no-live-while-fixing rule.

## Owner steps (keys never in chat, never in code)
1. Stripe Dashboard → toggle **Test mode** (top right / Developers).
2. Developers → API keys: copy **test** publishable (`pk_test_…`) and
   secret (`sk_test_…`) or restricted test key (`rk_test_…`).
3. Vercel → ned-spend-web → Settings → Environment Variables (Production):
   - `STRIPE_TEST_MODE=true`
   - `STRIPE_SECRET_KEY=` test secret
   - `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=` test publishable
   - `NEXT_PUBLIC_SITE_URL=https://ned-spend-web.vercel.app`
   - `SUPABASE_SERVICE_ROLE_KEY=` (Supabase → Settings → API, service role; server-only)
4. Stripe (test mode) → Developers → Webhooks → Add endpoint:
   `https://ned-spend-web.vercel.app/api/stripe/webhook`
   Events: `checkout.session.completed`,
   `checkout.session.async_payment_succeeded`,
   `checkout.session.async_payment_failed`, `checkout.session.expired`,
   `payment_intent.succeeded`, `payment_intent.payment_failed`,
   `charge.refunded`. Copy the signing secret (`whsec_…`) into Vercel
   as `STRIPE_WEBHOOK_SECRET`.
5. Migration 0009 applied/verified 2026-12-11. Apply migration
   0011 (Stripe order creation) in Supabase SQL Editor next.
6. Redeploy Vercel (env vars need a new deployment).
7. Test: use a product with **fresh confirmed stock** (unconfirmed/
   seed stock is blocked by design) → checkout → Pay with Stripe test
   card `4242 4242 4242 4242`, any future date/CVC. Expect success
   page, webhook 200, duplicate resend = `duplicate:true`, async
   unpaid session is NOT payment-confirmed. Test cancel path too.
   No supplier order is placed in test mode.
8. Refund test: signed-in admin calls `POST /api/admin/refunds` with
   paymentIntentId, amountCents, capturedCents, alreadyRefundedCents,
   `adminApproved:true`, `paymentVerified:true`. Over-remaining and
   unapproved refunds must refuse; repeat call must not double-refund
   (deterministic idempotency key).

## What the code does
- `POST /api/checkout/session`: slugs+quantities only from client;
  prices + fresh confirmed stock validated server-side; live-catalog
  outage blocks instead of seed charging; Idempotency-Key supported;
  flat $5.99 shipping estimate line; tax $0 until Stripe Tax enabled.
- `POST /api/stripe/webhook`: raw-body signature verification,
  live-mode events refused, event id claimed once (idempotency).
  Paid sessions create the order exactly once (migration 0011 +
  service role required, else 503 so Stripe retries); reconciliation
  mismatch = payment_review; refund/failed/expired reconcile.
  No supplier purchasing / auto-buy / automatic refunds.
- `/checkout/success`, `/checkout/cancel` pages.
- Disabled (503 + honest UI) unless test flag + `sk_test_`/`rk_test_` +
  `whsec_` all present.
