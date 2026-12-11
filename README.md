# NED SPEND — customer storefront (web)

A first customer-facing web storefront prototype using Next.js, React and TypeScript. The visual direction is Amazon-inspired: clean navigation, search, category browsing, product cards and a cart, using NED SPEND's blue/white brand.

## Run locally
1. Install Node.js 20 or newer.
2. Unzip this project and open a terminal in the project folder.
3. Run `npm install`.
4. Run `npm run dev`.
5. Open http://localhost:3000.

## Locked storefront design (2026-12-07)
- Palette: blue #247DE8 (main brand color), white #FFFFFF (main background). Clean, professional, Amazon-style.
- Logo: teddy bear is IN the logo only — `public/ned-spend-logo.png` (teddy bear + wordmark), top left in the header. No teddy-bear decoration anywhere else on the page.
- Homepage section order: header (logo, search, Orders, Saved items, cart, sign-in) → navigation (All Categories, Hot Offers, New Arrivals, Best Sellers, Help) → left sidebar (product categories) + main banner ("NED SPEND COLLECTION — Discover More. Spend Less.", "Shop the collection" CTA) → Deals & Offers → Popular Departments → New Arrivals → Best Sellers → Featured Collections → shop-all grid → footer (contact, shipping, returns, policies).
- Categories: Electronics, Home, Fashion, Beauty, Sports, Toys, Automotive, More (Pet Supplies) — mapped to the 8 Supabase categories (Electronics & Accessories, Home & Kitchen, Fashion & Accessories, Beauty & Personal Care, Sports & Fitness, Toys & Games, Car Accessories, Pet Supplies).
- How each section is populated (all from the catalog, never hard-coded lists): Deals = compare-at price above selling price (discount ≥1%); Popular Departments = live product counts per category; New Arrivals = reverse catalog order, labelled seed ordering because no arrival dates exist yet; Best Sellers = available-stock order, labelled seed ordering because no sales data exists yet (real ranking needs order data); Featured Collections = Car & Travel, Pet Care, Home Storage groups derived from catalog categories; out-of-stock products (availableStock === 0) are excluded from shopping sections and shown as unavailable. No fake ratings, reviews, or sales numbers. Supplier costs stay server-only.
- Sidebar collapses on mobile (≤900px); banner stacks; header Orders/Saved hide on small screens.

## Locked technology stack (2026-12-07, user-approved)

| Layer | Choice | Status in this project |
|---|---|---|
| Website | Next.js | Already in use (14.2.35) |
| Programming | TypeScript | Already in use |
| Design | Figma | Design reference only — no Figma file for NED SPEND yet |
| Styling | Tailwind CSS 3.4 | ADOPTED 2026-12-07 — `tailwind.config.ts` (brand #247DE8 tokens), `postcss.config.js`, directives in `app/globals.css`. All pages migrated 2026-12-07 (homepage, category, product detail, checkout, seller, supplier, admin, orders, sign-in) — Tailwind utilities + shared components; bespoke hero art, cart drawer and timeline keep the custom classes in `app/globals.css`, which stays as the underlying design system. Product cards are the shared `components/product-card.tsx` (template rebuild 2026-12-07, see `docs/TEMPLATE_SOURCES.md`); the old `.product-art` / `.product-card` classes were removed with it. ~175 dead CSS rules removed in the earlier pass; the tone classes (lavender/mint/peach/pink/blue/sand), `.heart`, and `.overlay` are live via data/homepage and were restored after a wrong sweep — see the comment at the bottom of `app/globals.css`. |
| UI components | shadcn/ui (hand-written, shadcn pattern) | ADOPTED 2026-12-07 — `components/ui/button.tsx`, `badge.tsx`, `input.tsx`, `card.tsx`, `select.tsx`, `table.tsx`, `stock-badge.tsx`, `page-shell.tsx` + `lib/utils.ts` (`cn`). No shadcn CLI was run. Used everywhere: add-to-cart, stock/sync badges (one shared mapping), filters, forms, admin/seller/supplier/order tables (horizontal-scroll wrapper so wide tables never overflow a ~390px phone). |
| Database | Supabase PostgreSQL | Already in use — project ned-spend live, migrations 0001–0006 applied, seed data live (3 suppliers, 6 active products, 18 offers); storefront reads the live catalog |
| Login | Supabase Auth | Gating built in this pass (`/admin/*` admin-only, `/seller/*` signed-in only, sign-in page at `/auth/sign-in`); no accounts exist yet |
| Product images | Supabase Storage | Planned — needs setup; product images are emoji/placeholder art today |
| Search | Meilisearch or Algolia | Planned — needs user account / spend; search today is client-side name filtering |
| Payments | Stripe | NOT connected — `/checkout` exists with cart summary, shipping address and smart-pricing order summary, but the payment step is visibly disabled and submitting stops at “Stripe not connected yet”; no charge, no order, no supplier call |
| Marketplace payouts | Stripe Connect | Planned — needs user account / spend; no payouts yet |
| Hosting | Vercel | Planned — needs user deploy; site runs locally only |
| Background automation | Inngest or Trigger.dev | Planned — needs user account; automation today is the local dry-run workers (`sync:suppliers`, `fulfill:orders`) |
| Email | Resend | Planned — needs user account / spend; no transactional email yet |
| Text messages | Twilio | Planned — needs user account / spend; no SMS yet |
| Error monitoring | Sentry | Planned — needs user account; no error monitoring wired yet |
| Analytics | PostHog | Planned — needs user account; no analytics wired yet |
| Code storage | GitHub | Planned — needs user account / repo; code lives in `~/workspace/ned-spend-web/` only, no remote yet |
| AI assistance | ChatGPT and Claude Code | In use — Muse (this build) plus the user's other AI tools |

## Build status by role (2026-12-07)

Supabase project ned-spend is live (us-east-1, Free) with migrations
0001–0006 applied and `.env.local` wired. Seed data is live in the
database (3 suppliers, 6 active products, 18 offers) and the storefront
reads the live catalog — the homepage shows “Live catalog — products
loaded from Supabase.” instead of the seed banner. Migration 0007
(tracking, returns, audit) is written but UNAPPLIED — see Database below.

| Role | Built in this project | Status |
|---|---|---|
| Product manager | Role-by-role status (this table) and milestones in this README | Done — this pass |
| UI/UX designer | Locked design: blue #247DE8 / white, teddy-bear logo top left, section order in "Locked storefront design" | Done |
| Frontend developer | Homepage, product pages, cart, seller center (`/seller`), sign-in page (`/auth/sign-in`), category pages (`/category/[slug]`), supplier dashboard (`/supplier`) | Done (seed data) |
| Backend developer | Order engine `lib/order-engine.ts` (validate → select supplier → route → exception), supplier selection `lib/supplier-selection.ts` | Done — dry-run only, no live DB writes |
| Full-stack developer | Storefront + admin inventory + seller center + supplier dashboard + auth gating, all in this repo | Done (prototype) |
| Database engineer | Migrations 0001–0007 applied live; `product_availability` view; RLS policies | Done — 0004 still UNTESTED with separate customer/seller/admin accounts |
| Integration engineer | Sync worker skeleton (`scripts/sync-suppliers.ts`, CSV in → `supplier_products` out) + product importer (`scripts/import-products.ts`, `npm run import:products`, dry-run by default, SKU mapping, bad rows rejected) | Skeleton / dry-run only — no live supplier, payment, or carrier connected |
| Automation engineer | Fulfilment worker dry-run (`scripts/fulfill-orders.ts`, `npm run fulfill:orders`) | Dry-run only — prints routing, writes nothing |
| DevOps / cloud engineer | Local build + production server verified; no hosting yet | Needs the user: Vercel deploy, domain |
| Cybersecurity engineer | `/admin/*` gated to admin role, `/seller/*` gated to signed-in users, server-side (`lib/supabase-server.ts`); supplier costs server-only; RLS in migrations | UI gate done, session-refresh middleware added 2026-12-07 (`middleware.ts`) — still needs: RLS account tests, security review before real data |
| QA / test engineer | `npm test` — 26 tests (selection, smart pricing, order engine, cart math, product importer mapping, catalog search/filters, inventory status, checkout summary, return validation), all passing | Done — no live-database tests yet |
| Data / AI engineer | Smart pricing `lib/smart-pricing.ts` (landed cost + shipping + fees + returns + ad allocation, 35% contribution-margin floor, never below floor); candidate intake `lib/supplier-candidates.ts`; see `docs/BLUEPRINT.md` + `docs/PRODUCT_SOURCING.md`; Best Sellers / New Arrivals are seed ordering, labelled as such | Done — real recommendations need order data |
| Mobile developer | Not started | Needs the user: Expo/React Native app is a later stage |

Still needs the user / an account / spend: Stripe Connect (payments, payouts, refunds), Vercel deployment, a domain, live supplier feeds (API/CSV/XML), creating customer/seller/admin test accounts and running the migration 0004 policy tests, and a real test order before any automatic supplier charge is enabled.

## Current implementation
- Responsive customer homepage and navigation
- Search by product name, description, contents and category (client-side; Meilisearch/Algolia is the later upgrade)
- Category pages at `/category/[slug]` for all 8 Supabase categories, with filters (search, price range, in-stock only, on-deal only) and sort; empty categories say so instead of pretending to have products
- Category filtering on the homepage (Car Accessories, Pet Supplies, Home & Kitchen have seed products; the other 5 categories exist as pages with no products yet)
- Inventory status on product cards and detail pages — Available / Low stock / Out of stock / Availability checking (stale or error feed, named). Out-of-stock products cannot be added to cart.
- Supplier dashboard at `/supplier` — registration form (draft, pending, saved in this browser only), connection status per seed supplier, catalog management view (mapped products, stock, sync state — no costs). No credentials collected here.
- Product importer (`scripts/import-products.ts`, `npm run import:products`) — dry-run by default; maps feed SKUs to existing NED SPEND products, classifies insert vs update, rejects bad rows (negative cost) and unknown products instead of inventing them; live mode needs `--live` + service-role credentials. Sample feed: `scripts/sample-import-feed.csv` (3 valid, 2 rejected).
- Seed product catalog: the 6 researched bundles ($39.99–$54.99), clearly labelled as seed data
- Seed product catalog: the 6 researched bundles ($39.99–$54.99), clearly labelled as seed data
- Product detail pages at `/product/[slug]` (contents, price, delivery estimate, stock state, add to cart)
- Add-to-cart, quantity updates and cart drawer — cart is shared between the homepage and detail pages through localStorage
- Brand logo asset (served with `next/image`)
- Admin inventory page at `/admin/inventory` (seed data: products monitored, low-stock, out-of-stock, sync errors, best supplier per product with reasons) — gated server-side to signed-in admins (`profiles.role = 'admin'`); visitors see a sign-in prompt, non-admins see a not-authorized page, and costs are never rendered for them
- Seller center at `/seller` — gated to signed-in users; dashboard, my-products drafts (local, `pending_review`, sellers cannot publish their own listings), add-product form with validation, orders view (no orders yet)
- Sign-in page at `/auth/sign-in` — real Supabase Auth email/password sign-in; no accounts exist yet, account creation is a setup step
- Order engine (`lib/order-engine.ts`) — pure functions: validates the cart, checks stock, runs supplier selection per line, routes lines to suppliers, groups supplier orders, sends any failed line to the exception queue; dry-run only, no live DB writes, no charges
- Smart pricing (`lib/smart-pricing.ts`) — pure functions: retail price from supplier cost + shipping + payment fee % + expected refund % + minimum profit floor, never below the floor, auto-adjusts when costs change; tested with the user's $30 cost / $5 shipping / $54.99 example
- Fulfilment worker dry-run (`scripts/fulfill-orders.ts`, run with `npm run fulfill:orders -- --file <order.json>`) — prints the supplier routing and the reservations that WOULD be made; writes nothing, needs no credentials
- QA tests (`npm test`, `scripts/run-tests.ts`) — 26 tests covering supplier selection (spec example picks Supplier C), smart pricing floor, order engine exceptions, cart totals, product importer mapping (insert vs update, bad-row and unknown-product rejection, CSV quoting), catalog search/filters, inventory status (all four states), checkout summary math (subtotal + flat shipping, $0 tax, fee/refund estimates) and return-request validation/drafts; all passing
- Supabase client helper (`lib/supabase.ts`) — the site builds and runs with no Supabase project; when env vars are set and the database holds active products, those replace the seed list
- Supplier selection engine in TypeScript (`lib/supplier-selection.ts`) — pure, tested function: drops ineligible suppliers (not active, not approved, stale sync, insufficient stock, margin below the 35% floor (user rule 2026-12-11, 50% target)), scores the rest on total cost, delivery, reliability/cancellations and stock buffer, returns the winner + approved backup, or an exception-queue outcome
- Supplier feed sync worker (`scripts/sync-suppliers.ts`, run with `npm run sync:suppliers -- --file <feed.csv> [--dry-run]`) — validates a CSV feed and upserts it into `supplier_products` under an `import_jobs` record; `--dry-run` writes nothing, live mode refuses to run without `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`
- `.gitignore` for `node_modules/`, `.next/`, `.env.local` and other secrets/build output

## Important: prototype status
This is a working frontend prototype, not a live marketplace yet. The 6 bundles are seed listings from Dec 2026 research — retail prices are page-verified comps, supplier costs are AliExpress/Alibaba single-unit prices before shipping/duty (some were estimates), and stock/delivery/reliability figures are illustrative placeholders, not live data. Supabase is connected (project ned-spend, migrations 0001–0006 applied) and the seed data is live in the database (3 suppliers, 6 active products, 18 offers), so the storefront reads the live catalog. There is no live supplier feed, no payment processing, no shipping integration, tax calculation, legal policy, or production hosting. Checkout exists as a page but is intentionally disabled until Stripe is connected.

## What is still NOT connected
- Supabase project ned-spend exists (created 2026-12-07, us-east-1, Free, healthy; `.env.local` wired). Migrations 0001–0007 are applied live. Migration 0004 has NOT been tested with separate customer/seller/admin accounts yet — its header lists the tests to run before any live use. Migration 0007 (tracking, returns, audit) applied live 2026-12-07, both parts, verified in Supabase. Seed data is live in the database (3 suppliers, 6 active products, 18 offers).
- Git backup: local repo only — first commit `e604e2a` (2026-12-07), `.env.local` excluded. No GitHub remote yet; pushing needs the user to create/connect a repo.
- No live supplier feeds — the sync worker skeleton exists (CSV in, `supplier_products` out), but no supplier has been connected and no feed has ever run live.
- No Stripe / payments, no order-to-supplier placement (the selection, order-engine and fulfilment dry-run code exists; nothing sends an order to a supplier yet). The `/checkout` page exists but its payment step is disabled and submitting stops at “Stripe not connected yet”.
- Auth gating is in place for the UI (`/admin/*` admin-only, `/seller/*` signed-in only, server-side check in `lib/supabase-server.ts`), but there are no user accounts yet, session-refresh middleware is in place (`middleware.ts`), and RLS is the real enforcement — test it with separate accounts before real data goes in.
- Fixed 2026-12-07 in migration 0003: supplier costs are now admin/service-role only (see Database below). The storefront gets stock and delivery estimates from the public-safe `product_availability` view instead.

## Audit 2026-12-07 — "fix everything" pass (what was found and fixed)
- **Supplier costs leaked into the browser bundle (FIXED, verified).** The old `lib/seed-catalog.ts` mixed public product data with supplier offers, and the built homepage JavaScript contained supplier names and cost figures (`supplierCostCents`, `Seed Supplier A`, `2139`, `1505`). Split into `lib/seed-products.ts` (public only, safe for client components) and `lib/seed-supplier-offers.ts` (server-only via the `server-only` package — a client import now fails at build time). Re-checked after the fix: no supplier names or cost figures in any built client chunk.
- **Admin page had no auth warning (FIXED, partially).** `/admin/inventory` is a server component, so its costs no longer ship in client JS, but the page itself is still unprotected — it now says so on the page and here. Real fix needs Supabase Auth + an admin gate; see "still NOT connected" above.
- **Next.js 14.2.15 had a known security vulnerability (FIXED).** Upgraded to **14.2.35**, the latest patched 14.2.x (see nextjs.org/blog/security-update-2025-12-11). Build and lint still pass.
- **No ESLint config, lint never actually ran (FIXED).** Added `.eslintrc.json` (`next/core-web-vitals`) with ESLint 8 + `eslint-config-next@14.2.35`, and fixed the one error it found (unescaped apostrophe in "Today's deals") plus a `useMemo` missing-dependency warning. Lint is now clean: `✔ No ESLint warnings or errors`. Logo images switched from `<img>` to `next/image`.
- **Seller/admin policy gaps (FIXED in SQL, UNTESTED live).** Migration 0004 adds seller ownership policies and admin policies — see Database below. It is marked untested in its own header: no live database exists to test it against.
- **No product detail pages, no sync worker, no .gitignore (FIXED).** All three built — see Current implementation.
- **Cart was per-page only (FIXED).** Homepage and detail pages now share one cart through localStorage (`ned-spend-cart`).

## QA + flicker fix 2026-12-07 (functional only — no design changes)
- **Site flicker (FIXED).** The homepage and checkout rendered seed products, then swapped the whole list after mount when the client fetch resolved — prices, stock badges, sort order and the seed/live note visibly changed. Both pages now fetch the live catalog on the server before first render (`app/page.tsx` → `HomeClient`, `app/checkout/page.tsx` → `CheckoutClient`, `lib/storefront-products.ts` for the shared mapping), with `force-dynamic` so data is fresh per visit. Verified in served HTML: live products and the "Live catalog" note on first load, no JS needed.
- **Cart edge cases (FIXED).** `readCart` drops corrupt/array/string/negative quantities; quantities cap at 99 per line everywhere; empty-cart and out-of-stock states already worked and were verified.
- **Full QA pass (2026-12-07).** Build clean, lint clean, **61 tests passing**. Production server 200 on all 12 main routes, unknown slugs 404, no dead links or dead buttons, no supplier-cost leak, live catalog verified (6 products, 6 availability rows), all three product-add paths verified in code. Live site: https://ned-spend-web.vercel.app/ (Vercel, deployed from GitHub `thatsaye10ball-alt/ned-spend-web`).
- **Design is now the user's.** He does not like the current UI and will supply his own design. No styling, layout or colour work was done in this pass, and none should be started without his design.

## Development roadmap — 12 milestones (user-locked sequence)

1. ~~Project inspection and setup~~ — DONE. Existing code, dependencies and structure checked; local build verified.
2. ~~Storefront design~~ — DONE. Locked design (blue #247DE8, teddy-bear logo top left), homepage sections in order.
3. ~~Database~~ — DONE. Supabase project ned-spend live, migrations 0001–0007 applied, RLS on. (0004 still untested with separate accounts.)
4. Product catalog — BUILT THIS PASS. Category pages for all 8 categories, filters, client-side search (name/description/contents/category). Search upgrade (Meilisearch/Algolia) needs a user account.
5. Supplier dashboard — BUILT THIS PASS. Registration (draft, pending), connection status, catalog management (stock + sync only, no costs). Live supplier records need admin approval in Supabase.
6. Product importer — BUILT THIS PASS. `scripts/import-products.ts`, dry-run by default, SKU mapping, bad rows rejected. Live import needs `--live` + service-role credentials and a real supplier-authorized feed.
7. Pricing engine — DONE. `lib/smart-pricing.ts`: floor never broken, tested with the $30/$5/$54.99 example; price-history trail built 2026-12-07 — `computeRetailPrice` / `adjustPriceOnCostChange` now return the `price_history` record server code inserts (pure functions, no DB writes; 0007 tables are live). Remaining: wire it to live cost changes via the sync worker.
8. Inventory synchronization — PARTLY BUILT. Status badges + stale/error flagging on cards and detail pages; sync worker skeleton + importer dry-run exist. Remaining: scheduled sync (Inngest/Trigger.dev — needs a user account), live feeds, reservations wired to real orders.
9. Shopping and payments — CHECKOUT PAGE BUILT, PAYMENTS NOT STARTED. Cart exists; `/checkout` shows cart summary, shipping address and smart-pricing order summary, with the payment step visibly disabled and submitting stopped at “Stripe not connected yet”. Still needs: a Stripe account + approval, order records written on payment, fraud controls. Automatic supplier purchasing stays DISABLED until test orders, reconciliation and refunds work.
10. Supplier fulfillment — BUILT IN CODE (Batch 7, 2026-12-07). `lib/fulfillment.ts`: purchase orders from paid order drafts, deterministic idempotency keys, duplicate submissions skipped, unverified payments refused, rejection → approved backup or exception queue, attempt trail. `lib/tracking.ts`: carrier format validation, status mapping, CSV import. Dry-run only — no live supplier call, automatic purchasing stays DISABLED until test orders, reconciliation and refunds work.
11. Tracking and returns — BUILT IN CODE, migration 0007 APPLIED LIVE 2026-12-07. Migration 0007 adds `returns`, `order_events`, `payment_events`, `price_history`, `inventory_events`, `audit_logs`; `/account/orders` and `/orders/[id]` show orders, shipments and the `order_events` timeline with honest empty states; the return form files a `pending_review` request. Communications and analytics (Batch 9, 2026-12-07): `lib/notifications.ts` builds order emails/texts and queues them in the disabled provider's outbox (Resend/Twilio not connected, nothing sent); `lib/analytics.ts` computes revenue, costs, profit and margin from real order records and returns zeros honestly with no orders. Still needs: carrier integration, Resend and Twilio accounts, Sentry and PostHog accounts, and Stripe refunds before any return can be refunded.
12. Deployment and launch — LAUNCH CHECKLIST WRITTEN, NOT EXECUTED. `docs/LAUNCH_CHECKLIST.md` has the full milestone-12 plan in order (Vercel, domain, security checks, test orders, gradual launch), each item marked ready / needs an account / needs user approval. Needs Vercel deploy, domain purchase (user approval + spend), security review (including the 0004 account tests), test orders, then gradual launch.

## Next engineering stages (after the roadmap above)
1. ~~Styling milestone (locked stack)~~ — DONE 2026-12-07. Tailwind CSS 3.4 + shadcn-style components adopted (see the stack table) and all remaining pages migrated the same day — styling-only, no behaviour change. UI variant tests added (38 tests passing).
2. Template look rebuild — DONE 2026-12-07. Look rebuilt from three free MIT templates (Shopco, Vercel Commerce, OneStopShop — see `docs/TEMPLATE_SOURCES.md`): shared `components/product-card.tsx`, Shopco-style centered section headers with "View all" pills, hero stat row (real catalog numbers), Vercel three-item bento grid for Featured Collections and slide-in cart drawer, OneStopShop feature banners and link-only related-product cards. No behaviour, routes or business rules changed; 62 tests passing.
2. Build seller onboarding and seller center. *(Seller center UI exists; onboarding + live seller records remain.)*
3. Add marketplace payments/payouts with a supported provider and required verification.
4. Build order placement to suppliers, tracking, refunds and returns. *(Batch 7 + 9 decision layers are built in code and dry-run only — see roadmap items 10–11; the live supplier call, carrier APIs, Resend/Twilio, and Stripe remain.)*
5. Deploy web app and complete security, accessibility, privacy, tax and operational testing.

## Database
- `supabase/migrations/0001_marketplace_foundation.sql` creates starter tables for profiles, sellers, categories, suppliers, products, images, import jobs, orders, order items, shipments and reviews. It seeds the eight planned NED SPEND categories and enables Row Level Security, leaving sensitive writes to trusted server-side code.
- `supabase/migrations/0002_supplier_selection.sql` adds the supplier selection engine: a `supplier_products` table mapping many suppliers to each product (cost, shipping, delivery days, stock, sync freshness, reliability), atomic inventory reservations (with product_id/supplier_id denormalised for admin queries), a supplier-order attempt log (`supplier_orders`, readable as the `supplier_order_attempts` view), a fulfillment exception queue, an audit log, a `select_best_supplier()` SQL function that scores eligible suppliers instead of just picking the cheapest, and inventory/supplier admin views. It also fixes the role-escalation gap (a signed-in user can no longer change their own role) and adds an auth trigger that creates a profile row on signup. Run it in Supabase SQL Editor after 0001, once only. It has not been run against a live database yet.
- `supabase/migrations/0003_lock_supplier_costs.sql` fixes the public-read flag left in 0002: it drops the public read policy on `supplier_products` and replaces it with admin-only policies (`is_admin()` checks `profiles.role = 'admin'`), locks `select_best_supplier()` and the reserve/release/fulfil functions to the service role only, and adds a public-safe `product_availability` view (available stock, fastest delivery, in stock — no costs, supplier names or reliability scores) for the storefront. Run it after 0002, once only. It has not been run against a live database yet.
- `supabase/migrations/0004_seller_ownership_admin.sql` adds seller ownership and admin policies (25 policies): sellers read/write only their own store and products, with triggers blocking non-admins from approving their own store, publishing their own products, or moving a product to another seller; admins manage products, orders, customers, categories, suppliers, import jobs and the exception queue; order creation stays server-side only (deliberately NO insert policy for orders/order_items/shipments). Run it after 0003, once only. **UNTESTED against a live database** — the file header lists the four tests to run with separate customer, seller and admin accounts before any live use. Its triggers deliberately exempt the service role, so trusted server code can still change statuses.
- `supabase/migrations/0005_public_grants.sql` adds the table-level GRANTs anon/authenticated need before RLS policies can apply (Supabase only auto-grants tables made in its Table Editor). Applied live.
- `supabase/migrations/0006_fix_availability_view.sql` makes `supplier_product_is_fresh()` security definer so the public-safe `product_availability` view works for visitors. Applied live.
- `supabase/migrations/0007_tracking_returns_audit.sql` adds `returns`, `order_events`, `payment_events`, `price_history`, `inventory_events`, `audit_logs` plus additive shipping-address columns on `orders`, with RLS and grants. **Applied live 2026-12-07, both parts, verified in Supabase.**
- `supabase/seed/seed_bundles.sql` (optional, run once after 0001+0002) puts the same 6 bundles and their seed supplier offers into the database so the live catalog path has rows to read. Seed data only — see the file header.

**Do not treat these migrations as production-ready without review.** Migration 0004 is untested live, and the app still needs checkout/payment verification, order creation wiring, refunds, an admin auth gate, and security testing before live transactions.

## Supabase setup (next step for the user)
1. Create a Supabase project at https://supabase.com/ (free tier is fine to start). Do not send anyone your database password or secret keys.
2. Open SQL Editor in the project dashboard.
3. Run the migrations in order, once each: `0001_marketplace_foundation.sql`, `0002_supplier_selection.sql`, `0003_lock_supplier_costs.sql`, `0004_seller_ownership_admin.sql`, `0005_public_grants.sql`, `0006_fix_availability_view.sql`, then `0007_tracking_returns_audit.sql`. (0001–0007 are already applied live.)
4. Optionally run `supabase/seed/seed_bundles.sql` to load the 6 seed bundles.
5. Confirm the tables, categories and seed products were created.
6. Copy `.env.example` to `.env.local` and enter the project URL and publishable key from Supabase's Connect panel.
7. Run `npm install`, then `npm run dev`, and open http://localhost:3000 — the storefront will load products from Supabase instead of the seed list.
8. Never share secret keys or commit `.env.local` to Git.


## Deploy note (2026-12-07)

Vercel blocked the 2026-12-07 template-rebuild deploys (0ac2563, 87aaf08, de09283) because those commits were authored with nedspend689@gmail.com, which is not linked to any GitHub account. This commit is authored by the repo owner so Vercel deploys the same code. To avoid this, set the local git email to the GitHub account email: `git config user.email <GitHub account email>`.
