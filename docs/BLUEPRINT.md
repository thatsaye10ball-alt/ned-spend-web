# NED SPEND — Blueprint (summary)

Saved 2026-12-11 from the user's ChatGPT blueprint/master prompt,
summarized in our own words. This is the product direction; the
locked visual spec is `DESIGN_SYSTEM.md`, supplier research is
`SUPPLIER_PLATFORMS.md`, and the sourcing flow is
`PRODUCT_SOURCING.md`.

## Stages

1. **Stage 1 — curated store (now).** One NED SPEND storefront,
   hand-approved products, supplier-direct fulfillment. We never
   touch a package.
2. **Stage 2 — automated marketplace.** Supplier feeds/APIs,
   automated import review, pricing, inventory sync and order
   routing — enabled only after test orders, reconciliation and
   refund handling are proven.
3. **Stage 3 — multi-seller.** Third-party sellers on the same
   catalog/order engine, with seller review, payouts (Stripe
   Connect) and moderation.

Architecture stays one connected platform throughout: one database,
one order engine, one admin system shared by storefront, seller
center, supplier engine and admin dashboard.

## Brand

- Primary blue `#1769C2`, bright brand blue `#247DE8`, navy
  `#14243A`, light `#F3F7FC`, white.
- Clean NEDSPEND wordmark only, top left. No logo image / mascot
  (removed 2026-12-11). Favicon: simple white "N" on brand blue.
- Amazon-style organization + Temu-style discovery/deals. Copy the
  layout language, never either brand's logo, name or copy.

## Category priority

Home & Kitchen → Pet Supplies → Car Accessories → Sports/Fitness →
Fashion & Accessories/Clothing → Electronics gadgets → Beauty →
Toys & Games.

## Homepage

Announcement bar (honest promises only) → header (logo, search,
account, orders, cart) → department nav → hero → shop-by-category
tiles → Today's Deals (genuine discounts only) → Trending →
Home/everyday finds → Best Sellers (only with real sales data;
until then labelled seed ordering) → New Arrivals → trust section →
newsletter → footer with policies.

## Product cards

Real authorized-supplier photo (honest placeholder until then),
title, price, genuine compare-at/discount only, genuine rating
only (none until real reviews exist), shipping estimate, wishlist,
quick-add, reliable stock badge. No fake reviews, sales numbers,
scarcity or countdowns anywhere.

## Pricing engine

Retail must cover landed cost + shipping + payment fees + returns
allowance + ad allocation, leaving a contribution margin of at
least **35%** (user floor, 2026-12-11; 50% when possible).
Lower-price deal target: wholesale ~$10–$35, retail $30–$100.
Never publish below the floor without explicit admin approval.
Implemented in `lib/smart-pricing.ts`.

## Suppliers

- Lifecycle: Prospect → Contacted → Under review → Sample →
  Testing → Approved; Paused/Rejected at any point
  (`lib/supplier-candidates.ts` scorecard).
- Import review queue: candidates are evaluated (price target,
  margin floor, stock, warehouse) and split publish-ready /
  needs-review / rejected. A human approves before publish.
- Image permission and resale permission are recorded per
  supplier/product; no publish without both confirmed in writing.
- Inventory freshness: stale feeds block ordering; reservations
  are atomic; supplier orders are idempotent (no double order from
  a repeated webhook); failures go to the exception queue.
- Automatic purchasing stays **disabled** until test orders,
  reconciliation and refunds work end to end.
- No supplier order before payment is verified.

## Current supplier state (2026-12-11)

Audited with free accounts, outreach sent: CJdropshipping (best so
far — US warehouse, ~50% margin candidates), TopDawg, Wholesale2B,
Doba, Printful (merch). Alibaba pending. Spocket skipped (no free
tier / no custom-store API). Details in `SUPPLIER_PLATFORMS.md`.

## Blueprint part 2 — pilot, margins, product score (2026-12-11)

Launch is a **curated store**: ~40 pilot products, allocated
Home & Kitchen 14, Pet Supplies 10, Car Accessories 8,
Sports & Fitness 3, Accessories 2, Electronics 1, Clothing 1,
Beauty 1, Toys & Games 0 (`PILOT_ALLOCATION` in
`lib/supplier-candidates.ts`).

Gross-margin targets by category (default in parentheses):
Home/Pet/Car/Toys/Sports 40–50% (45), Clothing/Accessories/
Beauty 45–55% (50), Electronics 25–40% (35). Contribution margin
after payment fees, ads and returns should aim for 15–20% of
price. The user floor stays **35% minimum** — nothing prices
below it without explicit approval (`CATEGORY_MARGIN_TARGETS`,
`CONTRIBUTION_AIM` in `lib/smart-pricing.ts`).

Pricing formula:
`P = (landed cost + fixed fees) / (1 − payment% − ad% − returns% − desired contribution%)`
(`priceForContribution` in `lib/smart-pricing.ts`).

Product score /100 (`scoreProduct` in
`lib/supplier-candidates.ts`): demand 20, profit 20, supplier 15,
delivery 15, quality 10, competition 10, photo 5,
return/compliance 5. **80+ launch, 65–79 review, <65 reject.**
A critical issue (safety/compliance, no photo or resale
permission, supplier cannot fulfill) overrides the score and
rejects regardless of total.

Catalog display note: `product_availability` reads 0 when
supplier feeds go stale (24h default), not only when stock is
empty. The storefront treats a live 0 as stock *unconfirmed* —
products stay listed as "Availability checking", counts match the
catalog, and checkout/order paths still require confirmed stock.

## Database structure

Supabase migrations 0001–0007 hold the records and relationships.
Blueprint entity → where it lives:

| Entity | Table(s) / status |
| --- | --- |
| Products | `products`, `product_images` (name, SKU, images, cost server-side, selling price) |
| Categories | `categories` (department names; tile art is designed illustration) |
| Suppliers | `suppliers`, `supplier_products`, `supplier_events` (company, contact, API/feed connection, terms) |
| Inventory | `supplier_products` stock + `inventory_reservations`, `inventory_events` (stock, availability, supplier SKU, freshness) |
| Customers | `profiles` (account, role, delivery details) |
| Orders | `orders`, `order_events` (items, payment, shipping status) |
| Order Items | `order_items` (individual products and quantities) |
| Payments | `payment_events` (transaction references and status; Stripe not yet connected) |
| Reviews | `reviews` (rating, verified purchase, comments — genuine only) |
| Discounts | Compare-at pricing on `products` + `price_history`; coupon codes not built yet |
| Sellers | `sellers` (future marketplace vendor profiles, Stage 3) |
| Commissions | Not built yet — seller fees/payouts arrive with Stage 3 |
| Returns | `returns` (reason, approval, refund status) |
| Fulfillment | `supplier_orders`, `shipments`, `fulfillment_exceptions`, `import_jobs`, `audit_logs` |

Supplier costs live server/admin-side only (migration 0003 locks
them from public reads) and never reach shopper HTML.

## Supplier automation flow

The supplier connection layer is separate from the storefront
design, so suppliers can be added without rebuilding the shop.
Shown in the admin control center (`/admin/inventory`):

1. **Supplier catalog** — product information, images, costs, stock.
2. **NED SPEND product system** — import, verify photo/resale
   permission, calculate margins (35% floor), approve, publish.
3. **Customer places order** — payment confirmed and order recorded
   first; no supplier order before payment.
4. **Supplier receives order** — API or approved integration sends
   it once (idempotent); failures go to the exception queue.
5. **Tracking to customer** — supplier ships direct (we never touch
   a package); tracking syncs to the customer account.

Automatic supplier purchasing stays disabled until test orders,
reconciliation and refund handling are proven. Base44 supports
catalog imports and custom supplier API integrations, but provides
no universal built-in supplier marketplace — actual suppliers must
be chosen and connected individually, same as here.
