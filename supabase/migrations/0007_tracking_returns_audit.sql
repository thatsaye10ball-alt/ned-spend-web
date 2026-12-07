-- NED SPEND migration 0007 — tracking, returns and audit trail
-- Run in Supabase SQL Editor AFTER 0001-0006. Run once only.
--
-- *** UNAPPLIED — NOT yet run against the live database (2026-12-07). ***
-- This file only adds tables/columns that do not exist yet. It does NOT
-- recreate or alter any existing table destructively: orders, order_items
-- and shipments (0001) are left intact, and the only change to orders is
-- additive nullable shipping-address columns (see below).
--
-- What it adds (locked architecture, milestone 11 — tracking & returns):
--   * returns          — customer return requests, pending review only.
--                        No refund is ever executed by this table: a
--                        refund happens only when an admin moves a row to
--                        'refunded' after a real Stripe refund (milestone 9).
--   * order_events     — the order status timeline customers see on
--                        /account/orders and /orders/[id]. Written by
--                        trusted server code only (no authenticated
--                        insert policy — service role bypasses RLS).
--   * payment_events  — Stripe webhook / payment-attempt trail. Service
--                        role only for writes; customers read only their
--                        own order's rows. No payment data beyond the
--                        provider event id, type and amount is stored.
--   * price_history    — every retail-price / supplier-cost change, so
--                        the smart-pricing engine (lib/smart-pricing.ts)
--                        has a trail when it auto-adjusts a price.
--   * inventory_events — reservation / sync / adjustment trail backing
--                        the inventory_reservations table from 0002.
--   * audit_logs       — general platform audit (admin actions, status
--                        changes). Admin-read only; service role writes.
--                        (supplier_events from 0002 stays the supplier
--                        audit trail; this one covers everything else.)
--   * orders gains nullable shipping-address columns, so checkout can
--                        store the address with the order once Stripe
--                        lands. No existing column is touched.
--
-- How to verify after running (Supabase SQL Editor):
--   1. select table_name from information_schema.tables
--      where table_schema = 'public'
--      and table_name in ('returns','order_events','payment_events',
--        'price_history','inventory_events','audit_logs');
--      -- expect all six rows.
--   2. select column_name from information_schema.columns
--      where table_schema = 'public' and table_name = 'orders'
--      and column_name like 'shipping_%';  -- expect 7 rows.
--   3. As a signed-in non-admin customer, confirm you can SELECT only
--      your own rows from returns/order_events/payment_events and get
--      nothing from price_history/inventory_events/audit_logs, and that
--      INSERT into order_events/payment_events/audit_logs is denied
--      (no policy) while INSERT into returns with status
--      'pending_review' on your own order succeeds.
--   4. Confirm no supplier cost column is readable by anon/authenticated
--      through these tables: none of them carries a cost field except
--      price_history.old/new_cost_cents, which is admin-read only.

-- ---------------------------------------------------------------------------
-- returns
-- ---------------------------------------------------------------------------
create table if not exists public.returns (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  order_item_id uuid references public.order_items(id) on delete cascade,
  customer_user_id uuid not null references public.profiles(id) on delete restrict,
  reason text not null check (reason in (
    'damaged', 'defective', 'wrong_item', 'not_as_described',
    'changed_mind', 'other'
  )),
  reason_detail text,
  status text not null default 'pending_review' check (status in (
    'pending_review', 'approved', 'rejected', 'refunded', 'closed'
  )),
  -- Refund amount, filled by an admin ONLY after a real Stripe refund
  -- has been issued. Never set by the customer, never set by this app
  -- until milestone 9 (Stripe) is connected.
  refund_cents integer check (refund_cents is null or refund_cents >= 0),
  admin_note text,
  requested_at timestamptz not null default now(),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists returns_order_id_idx on public.returns (order_id);
create index if not exists returns_customer_idx on public.returns (customer_user_id, created_at desc);
create index if not exists returns_status_idx on public.returns (status, created_at desc);

-- ---------------------------------------------------------------------------
-- order_events — status timeline for an order
-- ---------------------------------------------------------------------------
create table if not exists public.order_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  event_type text not null check (event_type in (
    'order_placed', 'payment_pending', 'payment_confirmed',
    'payment_failed', 'supplier_routed', 'shipped',
    'out_for_delivery', 'delivered', 'return_requested',
    'return_approved', 'return_rejected', 'refunded',
    'cancelled', 'note'
  )),
  message text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists order_events_order_idx
  on public.order_events (order_id, created_at);

-- ---------------------------------------------------------------------------
-- payment_events — Stripe / payment-attempt trail
-- ---------------------------------------------------------------------------
create table if not exists public.payment_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  provider text not null default 'stripe',
  provider_event_id text unique,
  event_type text not null check (event_type in (
    'payment_intent_created', 'payment_succeeded', 'payment_failed',
    'refund_issued', 'chargeback'
  )),
  amount_cents integer not null check (amount_cents >= 0),
  currency char(3) not null default 'USD',
  -- Raw provider payload (ids and status only — never card numbers,
  -- never full PANs, never CVCs). Keep the payload minimal.
  payload jsonb,
  created_at timestamptz not null default now()
);
create index if not exists payment_events_order_idx
  on public.payment_events (order_id, created_at);

-- ---------------------------------------------------------------------------
-- price_history — smart-pricing adjustment trail
-- ---------------------------------------------------------------------------
create table if not exists public.price_history (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  supplier_id uuid references public.suppliers(id) on delete set null,
  old_price_cents integer check (old_price_cents is null or old_price_cents >= 0),
  new_price_cents integer check (new_price_cents is null or new_price_cents >= 0),
  old_cost_cents integer check (old_cost_cents is null or old_cost_cents >= 0),
  new_cost_cents integer check (new_cost_cents is null or new_cost_cents >= 0),
  reason text,
  changed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists price_history_product_idx
  on public.price_history (product_id, created_at desc);

-- ---------------------------------------------------------------------------
-- inventory_events — reservation / sync / adjustment trail
-- ---------------------------------------------------------------------------
create table if not exists public.inventory_events (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  supplier_id uuid references public.suppliers(id) on delete set null,
  event_type text not null check (event_type in (
    'reservation_created', 'reservation_released',
    'reservation_expired', 'stock_synced', 'stock_adjusted'
  )),
  quantity integer,
  reference_id uuid,
  created_at timestamptz not null default now()
);
create index if not exists inventory_events_product_idx
  on public.inventory_events (product_id, created_at desc);

-- ---------------------------------------------------------------------------
-- audit_logs — general platform audit trail
-- ---------------------------------------------------------------------------
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text,
  entity_id uuid,
  details jsonb,
  created_at timestamptz not null default now()
);
create index if not exists audit_logs_actor_idx
  on public.audit_logs (actor_user_id, created_at desc);
create index if not exists audit_logs_entity_idx
  on public.audit_logs (entity_type, entity_id, created_at desc);

-- ---------------------------------------------------------------------------
-- orders: additive shipping-address columns only (no existing column touched)
-- ---------------------------------------------------------------------------
alter table public.orders add column if not exists shipping_name text;
alter table public.orders add column if not exists shipping_address_line1 text;
alter table public.orders add column if not exists shipping_address_line2 text;
alter table public.orders add column if not exists shipping_city text;
alter table public.orders add column if not exists shipping_state text;
alter table public.orders add column if not exists shipping_postal_code text;
alter table public.orders add column if not exists shipping_country text default 'US';

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.returns enable row level security;
alter table public.order_events enable row level security;
alter table public.payment_events enable row level security;
alter table public.price_history enable row level security;
alter table public.inventory_events enable row level security;
alter table public.audit_logs enable row level security;

-- returns: customers read their own; customers may open a request on
-- their own order (status forced to pending_review); only admins change
-- status or set a refund. No customer update/delete policy exists.
create policy "customers read own returns" on public.returns
for select to authenticated using (customer_user_id = auth.uid());
create policy "customers open own return requests" on public.returns
for insert to authenticated
with check (
  customer_user_id = auth.uid()
  and status = 'pending_review'
  and refund_cents is null
  and exists (select 1 from public.orders o
              where o.id = returns.order_id
                and o.customer_user_id = auth.uid())
);
create policy "admins manage returns" on public.returns
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

-- order_events: customers read their own order's timeline; admins read
-- all. NO insert policy for authenticated — only the service role
-- (server code) writes events, so a customer can never forge a
-- "delivered" or "payment_confirmed" event.
create policy "customers read own order events" on public.order_events
for select to authenticated using (
  exists (select 1 from public.orders o
          where o.id = order_events.order_id
            and o.customer_user_id = auth.uid())
);
create policy "admins read order events" on public.order_events
for select to authenticated using (public.is_admin());

-- payment_events: same shape as order_events — customers read their own
-- order's rows, admins read all, writes are service-role only.
create policy "customers read own payment events" on public.payment_events
for select to authenticated using (
  exists (select 1 from public.orders o
          where o.id = payment_events.order_id
            and o.customer_user_id = auth.uid())
);
create policy "admins read payment events" on public.payment_events
for select to authenticated using (public.is_admin());

-- price_history: admin-read only. It carries supplier cost figures,
-- which never leave the admin boundary (see migration 0003).
create policy "admins read price history" on public.price_history
for select to authenticated using (public.is_admin());

-- inventory_events: admin-read only.
create policy "admins read inventory events" on public.inventory_events
for select to authenticated using (public.is_admin());

-- audit_logs: admin-read only; writes are service-role only.
create policy "admins read audit logs" on public.audit_logs
for select to authenticated using (public.is_admin());

-- ---------------------------------------------------------------------------
-- Table-level grants (0005 pattern: without a GRANT, RLS policies can
-- never apply — anon/authenticated get "permission denied" (42501).
-- A GRANT only opens the table; the policies above decide the rows.)
-- ---------------------------------------------------------------------------
grant select, insert on public.returns to authenticated;
grant select on public.order_events to authenticated;
grant select on public.payment_events to authenticated;
grant select on public.price_history to authenticated;
grant select on public.inventory_events to authenticated;
grant select on public.audit_logs to authenticated;
