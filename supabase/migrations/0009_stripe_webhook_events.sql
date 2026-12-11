-- NED SPEND migration 0009 — Stripe webhook idempotency (NOT YET APPLIED)
-- Apply in Supabase SQL Editor before relying on durable dedupe.
-- Service-role only: RLS on, no public policies. Stores event id/type
-- only — never card data, never personal data.
create table if not exists public.stripe_webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider_event_id text not null unique,
  event_type text not null,
  mode text not null default 'test' check (mode in ('test','live')),
  received_at timestamptz not null default now()
);
alter table public.stripe_webhook_events enable row level security;
-- No policies on purpose: anon/authenticated get nothing; the service
-- role (webhook route) bypasses RLS.
