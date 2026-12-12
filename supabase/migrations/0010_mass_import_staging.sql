-- NED SPEND migration 0010 — mass supplier import staging (DRAFT)
-- DO NOT APPLY until: Sam/supplier claim verified in writing, owner
-- approves live, and DB tier can hold the volume (8M rows >> free
-- tier). Prepared 2026-12-11, local/preview only, nothing applied.
-- Staging is service-role only: RLS on, no public policies. Staged
-- rows are never public; publish copies approved rows into
-- products/supplier_products/product_images through admin approval.

create table if not exists public.import_runs (
  id uuid primary key default gen_random_uuid(),
  supplier_id uuid not null references public.suppliers(id) on delete restrict,
  source text not null check (source in ('api','csv','xml','manual')),
  status text not null default 'queued'
    check (status in ('queued','running','paused','completed','failed')),
  cursor text,                       -- resume checkpoint (opaque)
  pages_done integer not null default 0 check (pages_done >= 0),
  rows_seen bigint not null default 0 check (rows_seen >= 0),
  rows_staged bigint not null default 0 check (rows_staged >= 0),
  rows_rejected bigint not null default 0 check (rows_rejected >= 0),
  claimed_total bigint,              -- supplier claim, e.g. 8000000, unverified
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.staging_products (
  id uuid primary key default gen_random_uuid(),
  run_id uuid references public.import_runs(id) on delete set null,
  supplier_id uuid not null references public.suppliers(id) on delete restrict,
  supplier_sku text,
  gtin text,
  offer_key text,                    -- supplier|sku dedupe (lib/mass-import.ts)
  product_key text,                  -- gtin|... cross-supplier product match
  fingerprint text not null,         -- brand|title, review hint only
  title text not null,
  brand text,
  category text,
  wholesale_cents integer check (wholesale_cents is null or wholesale_cents >= 0),
  shipping_cents integer check (shipping_cents is null or shipping_cents >= 0),
  suggested_retail_cents integer check (suggested_retail_cents is null or suggested_retail_cents >= 0),
  stock_quantity integer check (stock_quantity is null or stock_quantity >= 0),
  stock_synced_at timestamptz,
  delivery_days_max integer check (delivery_days_max is null or delivery_days_max >= 0),
  image_urls text[] not null default '{}',
  photo_permission_confirmed boolean not null default false,
  resale_permission_confirmed boolean not null default false,
  status text not null default 'needs_review'
    check (status in ('needs_review','ready_held','rejected','approved','published')),
  blockers text[] not null default '{}',
  raw jsonb,                         -- original feed row for audit/replay
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Idempotent upsert target: re-running a page never duplicates.
create unique index if not exists staging_products_offer_key_unique
  on public.staging_products(offer_key) where offer_key is not null;
create index if not exists staging_products_status_idx
  on public.staging_products(status, category);
create index if not exists staging_products_product_key_idx
  on public.staging_products(product_key) where product_key is not null;
create index if not exists staging_products_fingerprint_idx
  on public.staging_products(fingerprint);
-- Review-queue + title search over staged rows (admin only).
create index if not exists staging_products_title_trgm_idx
  on public.staging_products using gin (title gin_trgm_ops);

alter table public.import_runs enable row level security;
alter table public.staging_products enable row level security;
revoke all on public.import_runs from anon, authenticated;
revoke all on public.staging_products from anon, authenticated;
-- No policies on purpose: service role (worker/admin API) only.
-- pg_trgm extension must be enabled before the trigram index:
--   create extension if not exists pg_trgm;
-- At true 8M scale: partition staging_products by supplier/status,
-- move search to a dedicated engine (Meilisearch/Typesense) fed only
-- from published rows, and run ingestion in an external worker —
-- Vercel functions and Supabase free tier cannot ingest 8M rows.
