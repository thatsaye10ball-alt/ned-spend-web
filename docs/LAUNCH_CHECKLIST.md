# NED SPEND — Launch checklist (milestone 12)

Status: 2026-12-07. Code is built and verified locally; the database
(migrations 0001–0006 applied, seed live, 0007 part 1 running) is live
in Supabase. **Nothing on this page creates an account, spends money,
or deploys anything.** Each item says what it needs and who does it.

Legend: ✅ Ready · 🟡 Built in code, needs an account / approval ·
🔴 Blocked on the user · ⏳ Not started

## 1. Finish the database

| # | Item | Status | Notes |
|---|------|--------|-------|
| 1.1 | Migration 0007 applied (returns, order_events, payment_events, price_history, inventory_events, audit_logs, shipping columns) | 🟡 | Part 1 running in Supabase; part 2 (RLS + grants) still to run. Verify with the queries in the file header. Until it is applied, returns save as local drafts and the order timeline reports itself as unavailable. |
| 1.2 | Migration 0004 RLS account tests | 🔴 | Needs the user to create three test accounts (customer, seller, admin) in Supabase Auth and run the four tests in the 0004 header. Do this BEFORE any live transaction. |
| 1.3 | Seed data confirmed live | ✅ | 3 suppliers, 6 active products, 18 offers — verified in the Table Editor 2026-12-07. Live catalog read verified (6 products, 8 categories, supplier costs denied to visitors). |

## 2. Vercel project setup (hosting)

| # | Item | Status | Notes |
|---|------|--------|-------|
| 2.1 | Vercel account + project created from the GitHub repo (see §6) | 🟡 | Needs the user to sign in to Vercel and connect the repo. Free tier is fine to start. |
| 2.2 | Environment variables set in Vercel | 🟡 | `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` only. **Never** put the Supabase secret / service-role key in a `NEXT_PUBLIC_` variable or in Vercel's public env — service-role access stays in server-only code with a separate server secret, added only when the order engine is wired to write orders. |
| 2.3 | Production build passes on Vercel | 🟡 | `npm run build` passes locally (verified 2026-12-07). First Vercel deploy will confirm the same in their environment. |
| 2.4 | Preview the deployed site and check every route | 🟡 | `/`, `/category/[slug]`, `/product/[slug]`, `/checkout`, `/seller`, `/supplier`, `/account/orders`, `/admin/inventory`, `/auth/sign-in`. Confirm the homepage shows the **Live catalog** banner, not the seed banner. |

## 3. Domain (only when the user approves the spend)

| # | Item | Status | Notes |
|---|------|--------|-------|
| 3.1 | Buy a domain (e.g. nedspend.com or similar — user said do not buy one yet) | 🔴 | Blocked on user approval + spend. No domain is owned today. |
| 3.2 | Connect the domain in Vercel + DNS | 🟡 | After 3.1. Vercel issues the SSL certificate automatically. |

## 4. Security checks (before any real customer)

| # | Item | Status | Notes |
|---|------|--------|-------|
| 4.1 | RLS account tests (item 1.2) | 🔴 | Customer sees only own orders/returns/events; seller sees only own store/products; admin sees all; supplier costs invisible to anon and to customers/sellers. |
| 4.2 | Supplier-cost leak check | ✅ | Verified 2026-12-07: no `supplierCostCents` / supplier names in built client chunks or served HTML; anon read of `supplier_products` is denied; `price_history` is admin-read only. Re-run after every deploy (`npm run build`, then grep the `.next` output). |
| 4.3 | Admin gating check | 🟡 | `/admin/*` renders a sign-in prompt to visitors and a not-authorized page to non-admins (verified locally). Session-refresh middleware (`middleware.ts`) is in place. Still needs a real admin account to test end to end. |
| 4.4 | No secrets in the repo | ✅ | `.env.local` is gitignored; `git status` shows it excluded. Check again before the first push: `git ls-files | grep -i env` must be empty. |
| 4.5 | Security review before live launch | 🔴 | Per the hiring plan: a security specialist reviews database, access and payment security before live customers. Book only when the rest of this list is green. |

## 5. Payments — Stripe (milestone 9)

| # | Item | Status | Notes |
|---|------|--------|-------|
| 5.1 | Stripe account created + approved | 🔴 | Needs the user, in the browser, with business details. Subject to Stripe approval. |
| 5.2 | Stripe keys wired (publishable in client, secret server-only) | 🟡 | After 5.1. Checkout payment step is currently visibly disabled and submitting stops at “Stripe not connected yet” — that is deliberate. |
| 5.3 | Stripe Connect for seller payouts | 🟡 | After 5.1. Eligible sellers only, subject to Stripe verification. |
| 5.4 | Webhook endpoint + idempotency | ⏳ | Payment webhook must record `payment_events` (migration 0007) and must never create a second order from a repeated webhook — one idempotency key per order, checked before any supplier order is created. |
| 5.5 | Refund path | ⏳ | Returns stay `pending_review` until an admin issues a real Stripe refund; only then may the return move to `refunded`. |

## 6. Code backup — GitHub

| # | Item | Status | Notes |
|---|------|--------|-------|
| 6.1 | Local git repo | ✅ | Initialized, first commit `e604e2a` (2026-12-07). `.env.local` excluded. |
| 6.2 | GitHub repo created + remote added + pushed | 🔴 | Needs the user to create the repo (or connect an existing one). No remote exists yet — do NOT invent a repo URL. After the push, Vercel (§2) connects to it. |

## 7. Supplier and automation readiness

| # | Item | Status | Notes |
|---|------|--------|-------|
| 7.1 | At least one live supplier feed connected (API/CSV/XML) | 🔴 | Needs a supplier agreement + feed credentials, stored server-side only, never in frontend code. The importer (`scripts/import-products.ts`) and sync worker are dry-run ready. |
| 7.2 | Scheduled inventory sync | 🟡 | Inngest or Trigger.dev — needs an account. Until then, sync runs manually and stale feeds are flagged “Availability checking” instead of being sold as live. |
| 7.3 | Supplier selection verified against live offers | 🟡 | Selection engine + order engine are tested in code (33 tests). Re-verify with live offers before the first real order. |
| 7.4 | Automatic supplier purchasing | 🔴 | **Stays DISABLED** until test orders, reconciliation and refund handling all work (user rule). The fulfillment engine (`lib/fulfillment.ts`, Batch 7, built in code 2026-12-07) is the decision layer only: it refuses unverified payments, deduplicates by idempotency key, and falls back to the approved backup on rejection — but it is dry-run only and makes no live supplier call. |
| 7.5 | Fulfillment engine (Batch 7) | ✅ | Built in code 2026-12-07: `lib/fulfillment.ts` (purchase orders, idempotency keys, backup fallback, attempt trail) + `lib/tracking.ts` (carrier format validation, status mapping, CSV import). 57 tests passing. No live supplier or carrier call — see §11. |

## 8. Test orders (do this on the deployed site, before launch)

| # | Item | Status | Notes |
|---|------|--------|-------|
| 8.1 | One full test order end to end | ⏳ | Browse → cart → checkout → test payment → order record → supplier routing (dry-run) → tracking page shows the order and its `order_events` timeline. |
| 8.2 | Reconciliation | ⏳ | The test order's payment, supplier cost and fees reconcile to the cent; the `payment_events` and `order_events` rows exist for it. |
| 8.3 | Refund test | ⏳ | File a return on the test order, approve it, issue the Stripe test refund, confirm the return moves to `refunded` and the amounts match. |
| 8.4 | Failure tests | ⏳ | Out-of-stock cart, stale-feed product, and a repeated webhook — each must fail safely (exception queue / no duplicate order), never charge twice or order twice. |

## 9. Notifications and operations

| # | Item | Status | Notes |
|---|------|--------|-------|
| 9.1 | Resend (order emails) | 🟡 | Needs an account. The notification engine (`lib/notifications.ts`, Batch 9, built in code 2026-12-07) builds the emails and queues them in the disabled provider's outbox — nothing is sent until Resend is wired. |
| 9.2 | Twilio (shipping texts) | 🟡 | Needs an account. Same engine, same outbox — SMS templates are built, nothing is sent until Twilio is wired. |
| 9.3 | Sentry (error monitoring) | 🟡 | Needs an account. Add before launch so a production error is seen, not guessed at. |
| 9.4 | PostHog (analytics) | 🟡 | Needs an account. The analytics engine (`lib/analytics.ts`, Batch 9, built in code 2026-12-07) computes revenue, costs, profit and margin from real order records — it reports zeros honestly when there are no orders. PostHog adds product-usage/conversion tracking on top; it does not replace the order-based numbers. |
| 9.5 | Carrier tracking | ⏳ | No carrier connected yet. The tracking engine (`lib/tracking.ts`, Batch 7) validates tracking numbers and maps carrier statuses from supplier feeds or CSV imports. Tracking pages show the `order_events` timeline; carrier numbers appear only once a carrier integration exists. |

## 11. Coding batches 7 and 9 — built in code, dry-run only (2026-12-07)

| Batch | What was built | Status | Still blocked (live) |
|---|---|---|---|
| 7 — Fulfillment automation | `lib/fulfillment.ts`: supplier purchase orders from paid order drafts, deterministic idempotency keys (`ful-<order>-<supplier>-<hash>`), duplicate submissions skipped, unverified payments refused, rejection → approved backup or exception queue, attempt trail. `lib/tracking.ts`: UPS/FedEx/USPS/DHL format validation, carrier-status → order-status mapping, object + CSV parsing with per-row reasons. `scripts/test-fulfillment.ts` (`npm run fulfill:test`): 8-scenario dry-run walkthrough. | ✅ Built in code, 57 tests passing | Live supplier API call (needs a supplier agreement + feed credentials), automatic purchasing (stays disabled until test orders, reconciliation and refunds work), carrier APIs (need carrier accounts). |
| 9 — Communications and analytics | `lib/notifications.ts`: typed events (order confirmed/shipped/delivered, return requested, refund issued, order exception), email + SMS templates, disabled provider that queues to an in-memory outbox — no message leaves the server. `lib/analytics.ts`: revenue, supplier cost, shipping, fees, refunds, gross profit and margin % overall and by day/product/supplier, from passed-in orders only; empty data returns zeros. | ✅ Built in code, 57 tests passing | Resend account (email), Twilio account (SMS), Sentry account (error monitoring), PostHog account (usage analytics), Meilisearch (search — client-side search works for 6 products). |

## 10. Gradual launch

1. All of §1–§5 green, §8 test orders passing.
2. Launch to a small group first (friends / test customers), with automatic supplier purchasing still off — route supplier orders manually and confirm each one.
3. Turn on automatic supplier purchasing only after a week of clean manual orders, reconciliation matching, and refunds working.
4. Then: sellers onboard gradually (approved one at a time), catalog grows from the ~200 dependable products the plan targets, and the Tailwind + shadcn styling milestone can run as a styling-only pass.

## What is NOT needed to launch

- A mobile app (web first, per the locked plan — Expo later).
- Meilisearch / Algolia (client-side search works for 6 products; add when the catalog grows).
- Paid tiers of anything above (start on free tiers; pay only when a real requirement justifies it).
