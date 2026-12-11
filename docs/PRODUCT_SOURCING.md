# NED SPEND — How we get our products

Supplier-direct dropshipping: suppliers own inventory, packing and
shipping. NED SPEND controls the storefront, listings, prices and
customer experience. **We never see or touch a package.**

## The flow

1. **Audit** — free account per platform, same Google login
   (Nedspend689@gmail.com). Check catalog, wholesale prices, US
   shipping, API/CSV access, photo/resale rights, returns.
2. **Candidates** — collect 20 high-selling, lower-price candidates
   per platform: name, wholesale, shipping, warehouse, delivery,
   stock, proposed retail. Target wholesale ~$10–$35, retail
   $30–$100, Temu-style deals/bundles.
3. **Outreach** — professional message from our account: who we
   are, custom website (not Shopify), direct-to-customer
   fulfillment, and the ask list (catalog, photos + commercial
   permission, wholesale prices, variations, API/CSV feed, shipping
   rates, tracking, returns, resale permission).
4. **Evaluate** — `lib/supplier-candidates.ts` scores each
   candidate: margin ≥ 35% after shipping/fees/returns/ads (50%
   when possible), price targets, stock, warehouse. Hidden prices
   are never guessed — verify first. Import review queue splits
   publish-ready / needs-review / rejected.
5. **Approve** — human approval per product. Photo permission AND
   resale permission must be confirmed in writing before publish.
   No fake photos, ratings, reviews or sales numbers.
6. **Import** — approved candidates map to the importer feed
   (`lib/feed-import.ts`, `scripts/import-products.ts`, dry-run by
   default). Supplier costs stay server/admin-side only — never in
   shopper HTML.
7. **Smart price** — `lib/smart-pricing.ts`: landed cost +
   shipping + fees + returns + ad allocation, 35% contribution
   margin floor, rounded to .99, auto-adjusts on cost changes,
   never below the floor.
8. **Publish** — listing goes live with real photo, genuine
   compare-at only, shipping estimate, stock badge.
9. **Paid order** — payment verified first (Stripe, not yet
   connected). No supplier order before payment.
10. **Supplier fulfillment** — selection engine picks the best
    eligible supplier (cost, stock, delivery, reliability — not
    cheapest only), reserves inventory atomically, places an
    idempotent supplier order; failures go to the exception queue.
    Automatic purchasing stays disabled until test orders,
    reconciliation and refunds are proven.
11. **Tracking** — supplier tracking flows into the customer
    account; returns follow the supplier's policy with photo proof
    for damage/wrong items.

## Supplier status (2026-12-11)

| Platform | Account | Outreach | Notes |
| --- | --- | --- | --- |
| CJdropshipping | Free, verified | Sent | Best so far: US warehouse, free shipping on many SKUs, ~50% margins. Photo/API permission asked, not yet confirmed. |
| TopDawg | Free Start-Up | Sent | US suppliers, photo/resale allowed in terms. CSV/API paywalled (Scale/Premier). |
| Wholesale2B | Free | Sent (ticket) | US catalog, margins before shipping. API/CSV $99.99/mo data plan. |
| Doba | Free | Sent | Prices hidden on free; sampled margins weak. Backup only. |
| Printful | Free | Sent | Merch/print-on-demand, real API. Premium base costs. |
| Alibaba | Buyer | Pending code | Manufacturers; MOQ/shipping to verify per product. |
| Spocket | Free signup | Skipped | No free tier, no custom-store API. |

Full evaluation: `SUPPLIER_PLATFORMS.md`. Direction:
`BLUEPRINT.md`.

## Automation flow (summary)

Supplier catalog → NED SPEND product system (import / verify /
margins / approve / publish) → customer order with payment
confirmed → supplier receives order via API or approved
integration → supplier ships direct → tracking syncs to customer.
Full detail and database map: `BLUEPRINT.md`.
