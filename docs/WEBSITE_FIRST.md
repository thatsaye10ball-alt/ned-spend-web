# NED SPEND — Website first, then mass outreach (2026-12-11)

Owner direction: fix/complete the website first — everything connected,
lots of products ready, buying flow into the owner's admin station —
then mass-send professional supplier emails.

## What is connected now

- **Storefront live** at ned-spend-web.vercel.app (GitHub → Vercel):
  homepage, search/suggestions, category/price-band filters, sort,
  deals, category pages, product pages/gallery, cart drawer, checkout
  summary + address validation + order-draft preparation.
- **Supabase live**: migrations 0001–0007 + seed; catalog server-side;
  supplier costs denied to visitors; admin role gating.
- **Admin station** (`/admin/inventory`, admin only): revenue vs gross/
  contribution profit, orders, stock, import queue with researched
  candidates (DRAFT), pricing/margins (35% floor), fulfillment
  exceptions, supplier outreach queue, connection checklist.
- **Engines built + tested dry-run**: smart pricing, supplier
  selection, order routing, fulfillment idempotency, tracking,
  notifications outbox, analytics, feed importer.

## Products: hella candidates, zero unauthorized listings

`lib/candidate-data.ts` loads the 2026-12-11 researched batches
(CJdropshipping, Printful, Wholesale2B, TopDawg, Doba — 40 each, 200 total) into the admin import
queue as **DRAFT only**. Costs/shipping/stock are audit figures; hidden
values stay null, never guessed. Nothing publishes until written photo
+ resale permission and human approval. Pilot: ~40 products,
Home 14 / Pet 10 / Car 8 first.

## Buying flow

Browse → cart → checkout (address + totals validated, order draft
prepared) → **payment disabled until Stripe** (hard stop, no fake
success, no order, no supplier call) → after Stripe: payment verified →
supplier routing → atomic reservation → idempotent supplier order →
tracking in customer account → returns pending review until real refund.

## Blocked, needs the owner / suppliers

| Item | Unblocked by |
| --- | --- |
| Stripe account + keys | Owner, in Stripe/Supabase dashboards only |
| Google sign-in enable | Owner, docs/GOOGLE_LOGIN.md |
| Supplier photo/resale permission + feed keys | Supplier replies (queue below) |
| Custom domain | Owner approval + purchase |
| RLS account tests | Customer/seller/admin test accounts |
| Email/SMS providers | Owner accounts at order volume |

## Mass professional outreach (prepared, NOT sent)

Template + queue live in `lib/outreach.ts` and the admin station.
`OUTREACH_SENDING_ENABLED = false`. When the owner approves after the
website pass: send one by one, personalized per supplier, from
Nedspend689@gmail.com — professional partnership email asking catalog,
photos + commercial permission, wholesale prices, API/CSV feed,
shipping, tracking, returns, resale permission. Never bulk-spam.

Queue state 2026-12-11: CJ/Printful/TopDawg contacted, replies pending;
Wholesale2B ticket #625369 and Doba (Retailer ID 10886691) replied and
need answers; Alibaba queued; Spocket skipped.

## Import-everything pass (2026-12-11)

All 200 audited candidates (40 per supplier × CJ/Printful/Wholesale2B/TopDawg/Doba), supplier records/status (`lib/supplier-records.ts`), nine departments, seed bundles, policies, outreach queue/templates, pricing rules/scorecard, connection checklist and Base44/Framer design notes (`docs/DESIGN_REFERENCES.md`) are imported into this Vercel app/admin. Everything unauthorized stays DRAFT: 0 publish-ready until written photo/resale permission + verified cost/shipping/stock + human approval. Cannot import: Stripe keys (owner account), supplier API credentials/feed keys (supplier permission/paid tiers), real product photos (authorized supplier files), Alibaba candidates (not yet delivered), Spocket catalog (no free tier).
