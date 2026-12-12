# NED SPEND — Mass Supplier Import Architecture ("8 million products")

Prepared 2026-12-11. Local/preview only. **Nothing live, nothing
published, nothing spent.** The 8M figure is Sam's unverified supplier
claim until verified in writing: who Sam is, company, catalog/API
access, wholesale + shipping prices, US fulfillment, tracking,
returns, fees, and written photo + resale permission. No publish
before that verification **and** explicit owner live approval.

Code: `lib/mass-import.ts` (pure planner/gates, tested).
Schema draft: `supabase/migrations/0010_mass_import_staging.sql`
(**not applied**). Existing gates reused: `lib/smart-pricing.ts`
(35% floor), `lib/supplier-apis.ts` (draft-only adapters),
`lib/automations.ts` (auto-buy OFF), `lib/feed-import.ts` (CSV).

## Pipeline (never one giant load)

1. **Verify supplier** — identity, terms, permission, feed/API docs,
   rate limits, sample page. Record in supplier scorecard.
2. **Paginated ingest** — cursor/page API or streamed CSV/XML,
   max 500 rows/page (`planPagination`), checkpoint after every page
   (`import_runs.cursor`), resume from checkpoint after any failure,
   exponential backoff + `Retry-After` on 429/5xx (`retryDelayMs`).
   8M rows = 16,000 pages = 800 worker runs at 20 pages/run.
3. **Stage, don't publish** — rows land in `staging_products`
   (service-role only, RLS deny-all), raw row kept for audit/replay.
   Unknown cost/shipping/stock stays null — never guessed.
4. **Dedupe** — offer key `supplier|sku` (unique upsert, re-runs are
   idempotent), GTIN product key (same product, many supplier
   offers; selection picks by cost/stock/delivery/reliability),
   brand+title fingerprint = review hint only, never auto-merge.
5. **Gate every row** (`evaluateStaged`): title/SKU, written photo +
   resale permission, authorized https images, known wholesale +
   shipping, retail clears **35% margin floor**, fresh stock
   (≤24h, >0), delivery estimate. Failures → `needs_review` with
   named blockers, or `rejected`. Passes → `ready_held`, still draft.
6. **Review** — admin queue by status/category/blocker; approve in
   batches (pilot allocation first: Home 14/Pet 10/Car 8/…), sample
   orders before scale. No auto-publish, no auto-buy.
7. **Publish** — only when supplier verified + admin approved +
   owner live approval (`publishAllowed`). Copy into
   `products`/`supplier_products`/`product_images`; supplier cost,
   name, margin never reach customers or search docs.
8. **Search/index** — index documents built only from published rows
   (`toSearchDoc`). Start: Postgres FTS/trigram on published
   products. At scale: Meilisearch/Typesense fed by publish events,
   faceted by category/price/availability; stale stock (>24h) drops
   to "Availability checking" and out of checkout, never sold blind.
9. **Sync** — incremental stock/price sync by cursor/`updated_since`
   where the API supports it, else scheduled page sweeps; price
   changes re-checked against the 35% floor, admin-approved;
   delisted/zero-stock rows unpublish, never silently sell.

## Capacity reality check

- ~1.5 KB/staged row + indexes ≈ **12 GB staging** for 8M rows,
  before published tables/search. That exceeds Supabase free tier
  and Vercel function limits: real 8M ingest needs a paid DB tier
  and an external long-running worker (queue + cron), decided and
  paid by owner — not started here.
- Images stay authorized remote URLs until permission + CDN/storage
  decision; no scraping, no copied catalogs/photos.
- Rollout: pilot ~40 → 1k → 10k → category waves, measuring margin,
  delivery, returns, support load at each step. Catalog size is not
  the goal; first 100 profitable fulfilled orders is.

## Blockers before any live import

Sam verification + written permission · feed/API credentials
(owner-created, server env only) · migration 0010 applied on a tier
that fits · worker/queue choice · admin review capacity · Stripe
test checkout + confirmed stock · owner live approval.
