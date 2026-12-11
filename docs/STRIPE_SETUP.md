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

## Owner steps (keys never in chat, never in code)
1. Stripe Dashboard → toggle **Test mode** (top right / Developers).
2. Developers → API keys: copy **test** publishable (`pk_test_…`) and
   secret (`sk_test_…`).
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
5. Apply `supabase/migrations/0009_stripe_webhook_events.sql` in the
   Supabase SQL Editor (durable webhook idempotency).
6. Redeploy Vercel (env vars need a new deployment).
7. Test: add a product → checkout → Pay with Stripe test card
   `4242 4242 4242 4242`, any future date/CVC. Expect success page,
   webhook 200 in Stripe Dashboard, duplicate resend = `duplicate:true`.
   Test cancel path too. No supplier order is placed in test mode.

## What the code does
- `POST /api/checkout/session`: slugs+quantities only from client;
  prices validated server-side from the catalog; flat $5.99 shipping
  estimate line; tax $0 until Stripe Tax deliberately enabled.
- `POST /api/stripe/webhook`: raw-body signature verification,
  live-mode events refused, event id claimed once (idempotency),
  minimal logging. No order creation / supplier purchasing / refunds
  yet — unlock only after test order + refund + reconciliation pass
  and owner approves live mode.
- `/checkout/success`, `/checkout/cancel` pages.
- Disabled (503 + honest UI) unless test flag + `sk_test_` +
  `whsec_` all present.
