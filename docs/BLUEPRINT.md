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
- Teddy-bear mascot in the logo only, top left. Selective use
  elsewhere (empty states at most) — never decoration everywhere.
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
