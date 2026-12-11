# NED SPEND — Supplier Platform Evaluation

Checked 2026-12-11 from public pages. Research only: no accounts created, no
supplier contacted, nothing paid. Every price/fee below names its source and
the date that source was checked; anything not verified is marked
**confirm this**. Prices change — re-check each platform's own pricing page
before paying anything.

## The constraint that decides everything

NED SPEND is a standalone Next.js + Supabase marketplace, **not Shopify**.
Shopify/WooCommerce/Wix apps do not plug in. A platform only works for us if
it offers one of:

1. An **API** a custom store can call (catalog, inventory, order submission,
   tracking), or
2. A **CSV/XML/FTP feed** our existing importer can consume
   (`lib/feed-import.ts`, `scripts/import-products.ts`,
   `scripts/sync-suppliers.ts` — CSV, dry-run by default).

Our existing supplier-import system, selection engine, smart pricing, and
dry-run fulfillment are already built. What we need from a platform is data
access + direct-to-customer fulfillment, not a store builder.

Hard rules that apply to every platform below: no fake product photos (real
authorized-supplier photography with commercial permission only), no supplier
order before payment is verified, automatic purchasing stays disabled until
test orders / reconciliation / refunds work, lean budget first, no spend
without the user's approval.

Our categories (8): Electronics & Accessories, Home & Kitchen, Beauty &
Personal Care, Fashion & Accessories, Sports & Fitness, Toys & Games, Car
Accessories, Pet Supplies. Current catalog: 6 bundle kits, $39.99–$54.99.

## Comparison table

| Platform | Catalog (claimed) | Shipping focus | Cheapest way to sell | Custom-store access (API/feed) | Verdict |
| --- | --- | --- | --- | --- | --- |
| **CJdropshipping** | 400k–1.3M SKUs (sources differ — confirm this) | China hub + 4 US fulfillment centers; US stock ~3–8 days, China ~4–22 days | Free to join; pay per order (product + shipping + fees) | **API for custom websites** + CSV/manual orders | **Strong** — only free option with a real custom-store API |
| **Wholesale2B** | 1.5M+ products, 100+ suppliers | Mostly US suppliers; delivery times per supplier — confirm this | $49.99/mo store plan; **$99.99/mo data plan** for us | **CSV/XML feeds + Dropship API** on the $99.99/mo "Download Product Data" plan (10,000 items) | **Possible** — best feed fit, but $99.99/mo before any sale |
| **TopDawg** | 500,000+ products, 3,000+ verified US suppliers | US suppliers, 2–5 business days | Free to browse; Business $49.99/mo ($34.99/mo billed annually) per integration | API + bulk CSV exist, but **API is Premier-only** ($199.99/mo; $139.99/mo billed annually) | **Possible** — great US shipping, API paywalled at the top tier |
| **Doba** | 1M+ products (claims vary — confirm this); ~90% US-warehouse stocked | US-focused; delivery per supplier — confirm this | Limited $29.99/mo (30 listings); trials $0.99 | Retailer API + FTP only on **Standard $149.99/mo** and up; product downloads capped per plan | **Poor for now** — API tier is the most expensive of the five |
| **Spocket** | 100M+ products claimed (incl. AliExpress) | US/EU suppliers, 2–5 days domestic | Starter $39.99/mo (25 products); 7-day trial; 0% transaction fee | **No public API / feed for custom stores found** — Shopify/WooCommerce/Wix/etc. plugins only | **Poor** — cannot connect to a standalone Next.js store |

Prices in this table: see per-platform sections for sources and dates.

---

## 1. CJdropshipping

**What it is.** Chinese sourcing + fulfillment platform: catalog, product
sourcing on request, warehousing (China hub plus overseas warehouses
including 4 US fulfillment centers), print-on-demand, custom packaging.
Catalog size claims differ by source (400,000+ SKUs vs 1.3M SKUs) —
**confirm this**. Sources: easync.io review (checked Oct 2026),
ecommerce-times.com reviews (2026).

**Shipping.** US-warehouse stock quoted 3–8 days in CJ's shipping calculator
(500 g parcel); China-stocked items 4–12 days in the same calculator, with
other 2026 sources reporting 8–22 days door-to-door from China. US warehouse
storage free 60 days, then per-volume/day with an Oct–Dec surcharge.
Sources: https://easync.io/articles/cj-dropshipping-review/ (Oct 2026
account check), https://ecomstacknavigator.site/reviews/cjdropshipping/
(Q3 2026 tests).

**Fees.** Free to join, no mandatory subscription; you pay per order
(product + shipping + optional services). Optional paid plans reported at
$15.99–$59.99/mo (easync, Oct 2026); another 2026 source reports "CJ Plus"
at $89/mo — **confirm this**, plan names/prices conflict between sources.
Per-order extras reported: sourcing fees, storage after the free window,
branding setup $29–$199/SKU. All **confirm this** on CJ's own fee page
before relying on them.

**Custom-store integration.** Yes — an API for custom websites is listed
alongside Shopify/WooCommerce/Wix/eBay/Etsy/TikTok Shop integrations, plus
CSV/manual order submission. This is the exact mechanism a standalone
Next.js/Supabase store needs: pull catalog/inventory, submit orders after
payment verification, receive tracking. API rate limits and exact endpoints:
**confirm this** in CJ's developer docs (public docs were not fully
verified in this pass). Source:
https://easync.io/articles/cj-dropshipping-review/

**Photos / resale permission.** CJ listings carry supplier images; an
explicit commercial image-use / resale-permission grant was **not found** in
public pages checked — **confirm this** in writing before using any image
on NED SPEND.

**Fulfillment / tracking / returns.** Direct-to-customer fulfillment with
tracking sync; orders sync in and are confirmed/paid per order (fits our
"no order before payment verified" rule). Returns run through CJ's
Refund/Resend/Return dispute policy: refund/resend for delayed (45+ days
USA), damaged, or bad-quality orders; returns to a CJ warehouse go into your
private inventory with **no refund** for the returned product — i.e.
change-of-mind returns are effectively on us. Source:
https://blog.cjdropshipping.com/detail/cj-drop-shipping-policy (note: this
policy page is old — **confirm this** is the current version).

**Verdict: Strong — approach first.** Only platform of the five that is free
to start *and* offers a custom-store API. Main risks: China-origin shipping
times on non-US stock (only list US-warehouse items, or label delivery
honestly per product), per-order fee creep, image rights unconfirmed.
Confirm before paying anything: API access terms on the free plan, image/
resale permission, US-warehouse catalog depth in our 8 categories, exact
per-order fees, current returns policy.

## 2. Wholesale2B

**What it is.** Dropship catalog aggregator (since 2004): 1.5M+ products
from 100+ mostly-US suppliers; Wholesale2B places orders with suppliers,
fetches tracking, and handles returns so you don't hold separate supplier
accounts. Sources: https://www.wholesale2b.com/dropship-features.html,
https://cj.wholesale2b.com/wholesale2b-prices.html (checked 2026-12-11 via
search index; plan figures cross-checked against Nov 2026 pricing reads).

**Shipping.** US-supplier focus; per-supplier delivery times not published
in pages checked — **confirm this**.

**Fees.** Free account to browse catalog + wholesale prices (no card, no
time limit). Store Integrations $49.99/mo ($449.91/yr), 2,500 items;
Amazon integration $99.99/mo; hosted Dropship Store $49.99/mo ($1.99 trial
listed); **Download Product Data $99.99/mo ($899.91/yr)**, 10,000 items.
Per order you still pay supplier wholesale price + shipping (+ fees —
**confirm this**). Sources: Wholesale2B pricing page figures read
2026-11-10 (retailpresso.com) and 2026-11-12 (doba.com review of
Wholesale2B pricing); re-check before paying.

**Custom-store integration.** Yes, on the Download Product Data plan:
customizable **CSV and XML feeds** (standard format across suppliers, URL
access, image zip files) plus a **Dropship API** for custom websites. CSV
feeds map directly onto our existing importer. Whether the API supports
programmatic order submission + tracking callbacks (vs feed-only), and feed
refresh frequency (daily updates claimed on integration pages):
**confirm this**.

**Photos / resale permission.** Feeds include product images / image zips;
explicit commercial image permission was **not found** — **confirm this**.

**Fulfillment / tracking / returns.** Wholesale2B places supplier orders,
fetches tracking codes, syncs inventory/orders/tracking, and manages
returns with suppliers — a single point of contact, which suits a lean
operation. Return windows/costs per supplier: **confirm this**.

**Verdict: Possible — best pure feed fit, second approach.** The CSV/XML +
API data plan is exactly what our importer was built for, and US suppliers
suit our delivery promises. The blocker is cost: $99.99/mo ($899.91/yr)
before the first sale, against a lean budget. Use the free account first to
verify catalog quality/margins in our categories; only pay when product
selection justifies it. Confirm before paying: API order submission, image
rights, per-order fees, delivery times, returns terms.

## 3. TopDawg

**What it is.** US dropshipping platform: 500,000+ products from 3,000+
verified US suppliers, real-time inventory sync, supplier fulfillment.
Categories include home, pets, fashion, electronics. Sources:
https://topdawg.com/dropshipping (checked 2026-12-11 via search index),
reviewgalore.com review (Nov 2026).

**Shipping.** US suppliers shipping domestically, 2–5 business days
(TopDawg's own claim), tracking typically within 24 hours / one business
day. Sources: https://topdawg.com/blog/topdawg-featured-in-forbes-why-us-based-dropshipping-is-the-future-of-ecommerce,
https://topdawg.com/dropshipping/companies-platform/shopify-dropshipping-app

**Fees.** Start-Up free (browse 500,000+ products, view wholesale prices;
no selling). Business $49.99/mo or $34.99/mo billed annually ($419.88/yr)
**per integration**, 1,000 integrated products, unlimited orders, 7-day
free trial reported. Scale $99.99/mo ($69.99 annual), 5,000 products,
branded packing slips. Premier $199.99/mo ($139.99 annual), 25,000
products, API access. Per-order processing fees exist (reported ~$1.50 on
Business, lower on higher tiers; TopDawg does not publish amounts —
**confirm this**). Sources: letsmetrix.com Shopify-listing pricing
(Dec 2026), alidropship.com comparison (Oct 2026), nolyn.ai (checked
2026-10-30).

**Custom-store integration.** A Custom Integration exists: Dropshipping API
+ bulk CSV tools for custom-built stores/marketplaces, real-time inventory,
automated order sync, tracking notifications. **But API access is
Premier-only** per TopDawg's own FAQ ("the API access add-on is available
only to Premier members"); bulk catalog downloads sit on Scale/Premier.
Whether CSV downloads on Scale are enough to run our importer without the
API (order submission would then be manual or via another route):
**confirm this**. Sources:
https://topdawg.com/dropshipping/companies-platform/custom-integration-api-csv,
https://topdawg.com/dropshipping/companies-platform/retailers/faq

**Photos / resale permission.** Products import with "professional images"
and descriptions; explicit commercial image permission / MAP restrictions
per brand: **confirm this** (TopDawg enforces MAP where applicable, which
can cap our pricing freedom on branded goods).

**Fulfillment / tracking / returns.** Suppliers pick/pack/ship direct;
tracking syncs back. Returns policy specifics were **not verified** in
public pages checked — **confirm this**.

**Verdict: Possible — third approach.** Best US delivery story of the five
and a free browsing tier to evaluate catalog/margins at $0. But the API we
need is locked behind Premier at $139.99–$199.99/mo, and pricing is per
integration. Path if pursued: free Start-Up to audit products → ask TopDawg
directly whether a custom Next.js store can run on CSV (Scale) or truly
needs Premier API, and get per-order fees + returns + image rights in
writing before paying.

## 4. Doba

**What it is.** US-focused supplier marketplace/aggregator (since 2002):
1M+ product catalog claimed (other figures circulate — **confirm this**),
~90% of products stocked in US warehouses per Doba, AI listing/research
tools, multi-supplier order management in one dashboard. Sources:
https://www.doba.com/blog/dropshipping-platforms/others/doba-alternatives-when-another-platform-fits-better-39896
(checked Nov 2026), salehoo.com review (2026).

**Shipping.** US-warehouse focus; delivery estimates vary by product/
supplier — **confirm this** per product before listing.

**Fees.** No permanent free plan. Limited $29.99/mo (1 store, 30 listings,
20 inventory capacity — too small to run a store), Basic $59.99/mo (2
stores, 250 listings, 450 product downloads/mo), Standard $149.99/mo (5
stores, 1,000 listings, 2,000 downloads/mo, **Retailer API 3 req/s + FTP**),
Enterprise $299.99/mo (15 stores, 2,500 listings, API 5 req/s). Quarterly
−5%, annual −15% (Standard $127.50/mo billed annually). Basic 7-day and
Standard 5-day trials at $0.99, auto-billing after. Per order: supplier
product price + shipping on top. Sources: https://www.doba.com/pricing
figures read 2026-11-15 (costofsoftware.com) and 2026-12-03
(marketingandsalessoftware.com); re-check before paying.

**Custom-store integration.** Retailer API + FTP exist but only from
Standard ($149.99/mo) up. Lower tiers are store/marketplace plugins
(Shopify, WooCommerce, Wix, BigCommerce, Amazon, eBay, Walmart, TikTok
Shop, etc.) plus capped product downloads. A standalone Next.js store
therefore needs the Standard tier minimum. API capabilities (order
submission, tracking webhooks): **confirm this**.

**Photos / resale permission.** Listings include supplier images; explicit
commercial permission **not found** — **confirm this**. Note suppliers can
restrict which marketplaces their products may be sold on — confirm a
custom storefront is allowed per supplier.

**Fulfillment / tracking / returns.** Orders route to suppliers, tracking
flows back; Doba advertises a universal return policy across suppliers
(details: **confirm this**). One 2026 source notes Doba's own refund terms
for subscriptions contradict each other (72-hour refund vs non-refundable)
— **confirm this** before any trial auto-bills.

**Verdict: Poor for now.** Solid US catalog, but the only tier that can
connect to our custom store is $149.99/mo ($127.50 annual) — the most
expensive API access of the five — and listing/download caps bite at every
tier. Revisit only if CJ/Wholesale2B/TopDawg catalogs prove weak in our
categories. Confirm before paying: API scope, image rights, marketplace
restrictions, subscription refund terms.

## 5. Spocket

**What it is.** Curated US/EU supplier marketplace (plus AliExpress/
Alibaba tooling), 100M+ products claimed including AliExpress, branded
invoicing on higher tiers, print-on-demand selection. Sources:
schemaninja.com review (Dec 2026), saastweaks.com (verified May 2026).

**Shipping.** US/EU suppliers, 2–5 days domestic claimed. Source:
saastweaks.com.

**Fees.** Free Basic plan to explore (limited products — **confirm this**;
some sources say no free version, only trial). Starter $39.99/mo (25 unique
products), Professional $59.99/mo ($24/mo billed yearly; 250 products, 25
premium), Empire $99.99/mo ($57 yearly; 10,000 products), Unicorn
$299.99/mo ($79 yearly; 25,000 products). 7-day free trial on paid plans,
0% transaction fee. Sources: schemaninja.com (Dec 2026), autonify.io
(confirmed on Spocket pricing page, 2026).

**Custom-store integration.** **None found.** Integrations are plugins/apps
for Shopify, WooCommerce, Wix, BigCommerce, Squarespace, Ecwid, Square,
eBay, Amazon. Multiple 2026 sources state Spocket does not offer a public
API for custom stores; no CSV/XML feed for custom sites was found. A
standalone Next.js/Supabase store cannot import its catalog or submit
orders programmatically through any documented mechanism — **confirm this**
directly with Spocket only if we want to rule it out definitively.

**Photos / resale permission.** Listings editable (titles, descriptions,
images) inside connected stores; commercial image permission for use
outside Spocket-connected stores: **confirm this** — moot without an
integration path.

**Fulfillment / tracking / returns.** Automated order fulfillment and
tracking inside connected stores; returns follow individual supplier
policies, handled via the Spocket dashboard. Source:
https://www.spocket.co/integrations/amazon-dropshipping-app

**Verdict: Poor — do not approach unless they announce a custom-store API.**
Good US/EU shipping and fair pricing, but it is built for Shopify-style
stores and cannot plug into NED SPEND. Paying for it would buy a catalog we
cannot connect.

---

## Recommended approach order

1. **CJdropshipping first ($0).** Free to join, custom-store API, US
   warehouses. With user approval: create the free account, verify API
   access on the free plan, audit US-warehouse products in our 8 categories
   against the $30–$100 / 50%+ margin target, get image/resale permission
   and per-order fees in writing. List only US-stock items (or label China
   delivery times honestly). Run test orders before enabling any automatic
   purchasing.
2. **Wholesale2B free account in parallel ($0 to browse).** Audit catalog,
   wholesale prices, and margins. Only consider the $99.99/mo data plan if
   CJ's catalog/margins fall short and projected sales cover the fee —
   that spend needs explicit user approval.
3. **TopDawg free Start-Up in parallel ($0 to browse).** Audit US catalog.
   Ask TopDawg whether CSV on Scale can feed a custom store or Premier API
   is mandatory, plus per-order fees, returns, image rights. No paid tier
   until those answers + margins justify $69.99–$199.99/mo.
4. **Doba: skip for now.** Revisit only if the three above fail; its API
   tier ($149.99/mo) is the worst value for a custom store.
5. **Spocket: skip.** No custom-store integration path.

General sequence for whichever platform(s) we pursue: free audit → written
answers to the ask list below → sample/test orders with payment verified →
import a small approved set via our existing importer (dry-run first) →
reconciliation + refund handling proven → only then consider automatic
purchasing. Expand toward more suppliers per category only after the first
platform proves out; do not pay five subscriptions at once.

## Standard supplier ask list

Ask every platform/supplier, in writing, before paying anything:

- Complete product catalog (with SKUs/variations) for our 8 categories
- Real product photos **and** commercial image-use permission for NED SPEND
  listings (multiple angles/variations where available)
- Wholesale prices, including any per-order, processing, or platform fees
- Product descriptions and variation data (size/color/etc.)
- Inventory API or CSV/XML/FTP feed: format, refresh frequency, rate
  limits, and whether orders + tracking work through the same API
- Shipping rates and delivery estimates by warehouse origin (US vs overseas)
- Direct-to-customer fulfillment terms (packaging, branded packing slips,
  processing time)
- Tracking updates: how/when tracking numbers are returned
- Return and refund policy: windows, who pays return shipping, damaged/
  wrong-item handling, change-of-mind returns
- Permission for NED SPEND to resell their products on our own storefront,
  including any MAP pricing or channel restrictions

## Draft outreach message (do not send without user approval)

> Subject: NED SPEND — custom-store supplier integration questions
>
> Hello,
>
> I'm Jamir Mitchell, building NED SPEND, a supplier-direct online
> marketplace (standalone custom storefront, not Shopify). Suppliers ship
> directly to our customers; we handle the storefront, pricing, and
> customer experience. Our categories are Electronics & Accessories, Home
> & Kitchen, Beauty & Personal Care, Fashion & Accessories, Sports &
> Fitness, Toys & Games, Car Accessories, and Pet Supplies, with target
> retail prices of $30–$100.
>
> Before we choose a plan, could you confirm in writing:
>
> 1. Can a custom-built store connect via API or CSV/XML feed for catalog,
>    inventory, order submission, and tracking? Which plan is required?
> 2. What are the exact plan prices, per-order/processing fees, and any
>    other charges?
> 3. Do we have permission to resell your suppliers' products on our own
>    storefront, and to use their product photos commercially in our
>    listings? Any MAP or channel restrictions?
> 4. Which products ship from US warehouses, and what are typical delivery
>    times and shipping rates?
> 5. What is your return/refund policy, including damaged or wrong items
>    and change-of-mind returns?
>
> We plan to start with a small approved product set and test orders
> before scaling. Thank you for your time.
>
> Jamir Mitchell
> NED SPEND

## Sources

Checked 2026-12-11 (search-index reads of official pages) plus dated
third-party pricing reads named inline above. Key official pages:

- TopDawg: https://topdawg.com/dropshipping ·
  https://topdawg.com/dropshipping/companies-platform/custom-integration-api-csv ·
  https://topdawg.com/dropshipping/companies-platform/retailers/faq
- Doba: https://www.doba.com/pricing · https://offers.doba.com/
- Wholesale2B: https://www.wholesale2b.com/dropship-features.html ·
  https://cj.wholesale2b.com/wholesale2b-prices.html
- Spocket: https://www.spocket.co/integrations/amazon-dropshipping-app
  (integrations/returns pattern; pricing via Dec 2026 reviews)
- CJdropshipping: https://blog.cjdropshipping.com/detail/cj-drop-shipping-policy
  (returns; old page — confirm current version)

Third-party pricing reads: reviewgalore.com, letsmetrix.com,
alidropship.com, nolyn.ai (TopDawg, Oct–Dec 2026); costofsoftware.com,
marketingandsalessoftware.com, salehoo.com (Doba, Nov–Dec 2026);
retailpresso.com, doba.com's Wholesale2B review (Nov 2026);
schemaninja.com, saastweaks.com, autonify.io (Spocket, 2026); easync.io,
ecomstacknavigator.site, ecommerce-times.com (CJ, 2026).
