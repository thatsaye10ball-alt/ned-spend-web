-- NED SPEND migration 0011 — Stripe test order creation (DRAFT, NOT APPLIED)
-- Apply in Supabase SQL Editor before relying on webhook order creation.
-- Additive only. Guest checkout orders have no profile yet, so
-- customer_user_id becomes nullable; signed-in orders keep it and RLS
-- own-order reads are unchanged. Service role writes orders from the
-- signed Stripe webhook; no public write policy is added.
alter table public.orders alter column customer_user_id drop not null;
alter table public.orders add column if not exists customer_email text;
alter table public.orders add column if not exists stripe_checkout_session_id text;
alter table public.orders add column if not exists stripe_payment_intent_id text;
alter table public.orders add column if not exists payment_status text not null default 'pending'
  check (payment_status in ('pending','paid','failed','expired','refunded','partially_refunded','review'));
alter table public.orders add column if not exists fulfillment_status text not null default 'awaiting_admin_approval'
  check (fulfillment_status in ('awaiting_admin_approval','approved','supplier_ordered','shipped','delivered','cancelled','exception'));
alter table public.orders add column if not exists refunded_cents integer not null default 0
  check (refunded_cents >= 0);
alter table public.orders add column if not exists updated_at timestamptz not null default now();
create unique index if not exists orders_stripe_checkout_session_unique
  on public.orders(stripe_checkout_session_id) where stripe_checkout_session_id is not null;
create unique index if not exists orders_stripe_payment_intent_unique
  on public.orders(stripe_payment_intent_id) where stripe_payment_intent_id is not null;
create index if not exists orders_payment_status_idx on public.orders(payment_status, created_at desc);
-- Verify:
-- select column_name from information_schema.columns where table_schema='public'
-- and table_name='orders' and column_name like 'stripe_%'; -- expect 2 rows
