# NED SPEND — go-live checklist (2026-12-11 pre-live audit)

Nothing below is optional for taking real money. Checkout stays OFF
until every "must" item is checked.

## Must — owner (Jamir)
- [ ] Approve commit/push of the website-first + pre-live passes, then eyeball live site phone + desktop.
- [ ] Stripe account approved; keys entered only in Stripe/Vercel dashboards, never chat. Test-mode order end to end before live keys.
- [ ] Domain bought + connected (canonical URL in lib/site.ts updated same day).
- [ ] Google sign-in enabled (docs/GOOGLE_LOGIN.md) and tested; email confirmation setting decided in Supabase Auth.
- [ ] Admin account exists with profiles.role='admin' (set server-side only); confirm only Jamir has it.
- [ ] Business setup: entity/EIN/bank, seller's permit/sales-tax, bookkeeping. Counsel review of policies (drafts at /policies/*), supplier/seller contracts. Accountant before significant sales.

## Must — database/security
- [x] Migrations 0008 + 0009 applied and verified 2026-12-11 (3 RLS policies + stripe_webhook_events, RLS on, anon/authenticated revoked). Free plan has no scheduled backups — upgrade/backup decision still open. See docs/RLS_TEST_PLAN.md.
- [ ] RLS test with separate customer/seller/admin accounts: customer sees only own orders; seller cannot publish/approve self or read supplier costs/other sellers; anon cannot read supplier_products, orders, profiles; admin can.
- [x] Migrations 0001–0009 applied live (0001–0007 + seed 2026-12-07; 0008/0009 verified 2026-12-11).
- [ ] CSP report-only header verified in browser against Supabase/Stripe/Google, then enforced (baseline headers in next.config.mjs).

## Must — suppliers/products
- [ ] Written photo + resale permission per supplier/product (CJ/Alibaba unconfirmed; TopDawg terms still verify per product). Candidates stay draft-only until then.
- [ ] Real supplier feed/API or CSV sync live; stale-stock rule verified (unconfirmed ≠ empty, checkout requires confirmed stock).
- [ ] Sample/test orders, reconciliation, refund path, webhook idempotency proven before auto-purchasing is enabled. Manual approval first.
- [ ] Prices pass 35% margin floor with real landed cost + shipping + fees; delivery estimates have a reasonable basis (FTC).
- [ ] Replace seed/demo listings + illustration placeholders with approved products and authorized photos; remove seed banners.

## Must — operations
- [ ] Support inbox monitored (Help page email), returns workflow staffed, order/tracking emails connected (Resend or similar).
- [ ] Tax calculation provider or Stripe Tax; shipping rates real (flat $5.99 estimate removed).
- [ ] Analytics/error monitoring (PostHog/Sentry) with privacy policy updated to match.
- [ ] Mass supplier outreach sent only after site is live and professional template approved; personalized, not spam-blasted.

## Already done in code (2026-12-11)
Storefront/search/filters/deals, category + product pages on live catalog,
cart + wishlist, checkout draft hard-stop, account orders/tracking/returns,
admin Control Room + 200 draft candidates + outreach queue, policy/help pages,
404/error/loading states, noindex on gated pages, security headers,
next/font, 90+ unit tests. Base44 Uni-Form clone + Framer template are
design references; this Next.js app is the store engine.
