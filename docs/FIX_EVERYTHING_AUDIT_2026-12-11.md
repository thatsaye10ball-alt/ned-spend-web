# NED SPEND — fix-everything audit (2026-12-11, local only)

Owner instruction: still fixing — **no commit, push, or live deploy**
from this pass. Safeguards preserved: no live payment, no automatic
supplier purchasing, no fake photos/ratings/stock/sales.

## Verified already in place
Storefront/search/categories/product pages/cart/wishlist; authorized
`product_images` wiring with labelled illustration fallback; Supabase
catalog + availability view; admin/seller/supplier gated pages;
import/pricing/selection/order/fulfillment/tracking/notification
engines dry-run tested; policies/help drafts; Stripe test session +
signed webhook; outreach log/120 queue.

## Fixed locally in this pass
1. **Supabase config guard** (`lib/supabase-config.ts`): public config
   must be https + publishable/anon key; secret/service-role keys in
   `NEXT_PUBLIC_*` are refused in browser/server/middleware clients.
2. **Checkout stock safety**: session route now reads fresh stock,
   blocks when live catalog is unavailable (no seed-data charging),
   and rejects unconfirmed or insufficient stock. Fresh positive
   `product_availability` confirms seed-bundle stock; stale stays
   "Availability checking" and cannot be sold.
3. **Checkout idempotency**: client sends a per-cart-signature
   Idempotency-Key; server shape-checks and passes it to Stripe.
4. **Shipping/tax honesty in metadata**: flat estimate labelled
   `flat_estimate_not_carrier_quote`; tax `0` +
   `not_configured_test_only`. UI already says both plainly.
5. **Webhook durability**: event classification + async-payment
   confirmation rule; durable claim failure returns 503 for Stripe
   retry instead of in-memory processing; handler failure releases
   the claim; success marks processed (migration 0009 status).
6. **Refund path (test only)**: pure decision rules (admin approved,
   payment verified, remaining-amount cap, deterministic idempotency)
   + admin-role-gated `POST /api/admin/refunds`. Live keys refused.
   No automatic refund from returns/webhooks.
7. **Migration 0008**: return item must belong to the same order;
   customer cannot preset refund/admin fields. **0009**: status/
   processed_at, index, revoke anon/authenticated grants.
8. **RLS test plan**: `docs/RLS_TEST_PLAN.md` account matrix.
9. **Security/a11y**: CSP report-only header (enforce only after
   browser verification); cart dialog focus trap + focus restore.
   Reduced-motion, focus-visible, skip link, aria labels already present.

## External blockers (cannot fix in code)
- Supabase: 0008 + 0009 applied/verified 2026-12-11 (Free plan, no scheduled backups); run RLS matrix with
  customer/seller/admin test accounts; confirm admin role holder;
  enable Google provider if wanted (`docs/GOOGLE_LOGIN.md`).
- Stripe: payout bank + public support details; test keys/webhook
  secret in Vercel only; test checkout/refund/reconciliation with a
  confirmed-stock product; Radar/tax settings review.
- Suppliers: written photo/resale permission, feed/API credentials,
  real costs/shipping/stock, sample/test orders. 200 candidates stay
  draft; seed listings/illustrations stay until approved products land.
- Shipping/tax: carrier quotes + Stripe Tax/tax provider + registrations.
- Business/legal: entity/EIN/bank, seller permit/sales tax, counsel
  policy/contract review, support inbox staffing, domain purchase.
- Ops: Resend/Twilio, Sentry/PostHog, scheduled sync — accounts needed.

## Launch gate
Real order only when: RLS matrix passes, Stripe test order + refund +
webhook duplicate + reconciliation pass, one approved supplier with
confirmed stock/permission fulfils a test order with tracking, and
owner approves live mode + deploy. Automatic purchasing stays OFF
until manual test orders prove out.

## Continuation (same day, still local only)
- Migrations 0008/0009 applied + verified in Supabase; docs, admin
  connection checklist, RLS plan, Stripe setup and migration headers
  updated to match. Free plan has no scheduled backups.
- Order page: stored tracking URLs render only if https
  (`safeTrackingUrl`, regression-tested); timeline/returns failure
  copy no longer falsely claims migration 0007 is unapplied.
- Re-audited shipping/tax (flat estimate + $0 tax labelled, test-only),
  accounts (RLS plan pending live test accounts), fulfillment/tracking
  (dry-run e2e passes, auto-purchasing OFF), mobile (viewport, overflow
  clip, scroll rails, tab bar), policies (honest drafts, counsel review
  pending). No further code blockers found in this pass.
- Verified: 115 tests pass, lint clean, production build clean.
  Working tree left uncommitted; nothing pushed or deployed.
