-- NED SPEND migration 0009 — Stripe webhook idempotency (APPLIED + VERIFIED 2026-12-11)
-- Apply in Supabase SQL Editor before relying on durable dedupe.
-- Service-role only: RLS on, no public policies, grants revoked.
-- Stores event id/type/status only — never card/personal data.
create table if not exists public.stripe_webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider_event_id text not null unique,
  event_type text not null,
  mode text not null default 'test' check (mode in ('test','live')),
  status text not null default 'claimed'
    check (status in ('claimed','processed','failed')),
  received_at timestamptz not null default now(),
  processed_at timestamptz
);
-- Safe if an earlier draft of this table was applied without status.
alter table public.stripe_webhook_events
  add column if not exists status text not null default 'claimed';
alter table public.stripe_webhook_events
  add column if not exists processed_at timestamptz;
create index if not exists stripe_webhook_events_received_idx
  on public.stripe_webhook_events (received_at desc);
alter table public.stripe_webhook_events enable row level security;
revoke all on public.stripe_webhook_events from anon, authenticated;
-- No policies on purpose: anon/authenticated get nothing; the service
-- role (webhook route) bypasses RLS.
