-- NED SPEND migration 0002 — supplier selection engine
-- Run in Supabase SQL Editor AFTER 0001_marketplace_foundation.sql, on a fresh
-- project. Run once only.
--
-- What this adds:
--   * supplier_products — one product mapped to MANY suppliers, each with its
--     own cost, shipping, delivery estimate, stock, sync freshness and
--     reliability. This replaces the single supplier_id on products as the
--     source of truth for fulfillment. The old products.supplier_id column is
--     kept for backwards compatibility and is no longer used for routing.
--   * inventory_reservations — atomic stock reservations taken when an order
--     is accepted, so two customers cannot buy the same last unit.
--   * supplier_orders — every order attempt sent to a supplier, with its
--     outcome, so retries and audits have a full trail. Exposed for reads
--     as the supplier_order_attempts view.
--   * inventory_reservations also carries product_id and supplier_id
--     (denormalised from supplier_products) for direct admin queries.
--   * fulfillment_exceptions — the exception queue. Orders that cannot be
--     fulfilled safely land here instead of being sent blindly.
--   * supplier_events — audit log for supplier changes and order attempts.
--   * select_best_supplier() — the selection function. It drops suppliers
--     that cannot fulfill (not active, not approved, stale sync, not enough
--     stock, margin below the product floor) and scores the rest on total
--     cost, delivery speed, reliability and stock buffer. Cheapest does not
--     automatically win.
--   * inventory_dashboard + supplier_performance views for the admin
--     inventory dashboard (low stock, out of stock, sync errors).
--   * Two fixes flagged in 0001: a trigger that stops a signed-in user
--     changing their own role, and an auth trigger that creates a profile
--     row when a user signs up.
--
-- Still not production-ready: checkout, payment verification, the sync
-- worker that keeps supplier stock/costs fresh, seller ownership policies
-- and security testing are still to come. Test with separate customer,
-- seller and admin accounts before live transactions.

-- ---------------------------------------------------------------------------
-- Margin floor on products
-- ---------------------------------------------------------------------------
-- A supplier order must leave at least this gross margin on the selling
-- price, before ads and operating costs. Default 50% matches the NED SPEND
-- screening target. Set it per product when a bundle needs a different floor.
alter table public.products
  add column if not exists min_margin_percent numeric(5,2)
    not null default 50.00
    check (min_margin_percent >= 0 and min_margin_percent <= 100);

-- How fresh a supplier's data must be before it can be trusted for an order.
-- A supplier whose feed has not synced within this window is treated as
-- stale and is skipped by selection until it syncs again.
alter table public.suppliers
  add column if not exists sync_max_age_minutes integer
    not null default 1440
    check (sync_max_age_minutes > 0);

-- ---------------------------------------------------------------------------
-- supplier_products: one product, many suppliers
-- ---------------------------------------------------------------------------
create table if not exists public.supplier_products (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  supplier_id uuid not null references public.suppliers(id) on delete restrict,
  supplier_product_id text,
  supplier_sku text,
  cost_cents integer not null check (cost_cents >= 0),
  shipping_cents integer not null default 0 check (shipping_cents >= 0),
  delivery_days_min integer check (delivery_days_min is null or delivery_days_min >= 0),
  delivery_days_max integer check (delivery_days_max is null or delivery_days_max >= 0),
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  reserved_quantity integer not null default 0 check (reserved_quantity >= 0),
  last_synced_at timestamptz,
  sync_status text not null default 'never'
    check (sync_status in ('ok', 'stale', 'error', 'never')),
  reliability_score numeric(5,2) not null default 50.00
    check (reliability_score >= 0 and reliability_score <= 100),
  cancellation_rate numeric(5,4) not null default 0
    check (cancellation_rate >= 0 and cancellation_rate <= 1),
  total_orders integer not null default 0 check (total_orders >= 0),
  successful_orders integer not null default 0 check (successful_orders >= 0),
  cancelled_orders integer not null default 0 check (cancelled_orders >= 0),
  is_approved boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (delivery_days_max is null or delivery_days_min is null
    or delivery_days_max >= delivery_days_min),
  check (reserved_quantity <= stock_quantity)
);

comment on table public.supplier_products is
  'One row per supplier offering of a product. Selection reads from here, never from products.supplier_id.';

-- One mapping per supplier SKU of a product. The same supplier may offer the
-- same product under more than one SKU; each gets its own row.
create unique index if not exists supplier_products_product_supplier_sku_unique
  on public.supplier_products(product_id, supplier_id, supplier_sku)
  where supplier_sku is not null;

create index if not exists supplier_products_product_idx
  on public.supplier_products(product_id);
create index if not exists supplier_products_supplier_idx
  on public.supplier_products(supplier_id);

-- ---------------------------------------------------------------------------
-- inventory_reservations: atomic stock holds
-- ---------------------------------------------------------------------------
create table if not exists public.inventory_reservations (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  order_item_id uuid references public.order_items(id) on delete cascade,
  supplier_product_id uuid not null references public.supplier_products(id) on delete restrict,
  -- Denormalised from supplier_products for direct admin queries. Filled
  -- by reserve_supplier_inventory(); never set by a public client.
  product_id uuid references public.products(id) on delete cascade,
  supplier_id uuid references public.suppliers(id) on delete restrict,
  quantity integer not null check (quantity > 0),
  status text not null default 'reserved'
    check (status in ('reserved', 'released', 'fulfilled', 'expired')),
  reserved_at timestamptz not null default now(),
  expires_at timestamptz,
  released_at timestamptz
);

create index if not exists inventory_reservations_supplier_product_idx
  on public.inventory_reservations(supplier_product_id)
  where status = 'reserved';
create index if not exists inventory_reservations_product_idx
  on public.inventory_reservations(product_id)
  where status = 'reserved';
create index if not exists inventory_reservations_order_idx
  on public.inventory_reservations(order_id);

-- ---------------------------------------------------------------------------
-- supplier_orders: every fulfillment attempt, kept for audit
-- ---------------------------------------------------------------------------
create table if not exists public.supplier_orders (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  order_item_id uuid references public.order_items(id) on delete cascade,
  supplier_product_id uuid references public.supplier_products(id) on delete restrict,
  supplier_id uuid not null references public.suppliers(id) on delete restrict,
  attempt_number integer not null default 1 check (attempt_number >= 1),
  status text not null default 'pending'
    check (status in ('pending', 'sent', 'confirmed', 'rejected', 'failed', 'cancelled')),
  total_cost_cents integer check (total_cost_cents is null or total_cost_cents >= 0),
  supplier_order_reference text,
  message text,
  created_at timestamptz not null default now(),
  responded_at timestamptz
);

create index if not exists supplier_orders_order_idx
  on public.supplier_orders(order_id);
create index if not exists supplier_orders_supplier_idx
  on public.supplier_orders(supplier_id);

-- Read alias for the audit table, under the name the fulfilment code uses.
-- Every attempt to place a supplier order is one row of supplier_orders;
-- this view is the same trail, without duplicating it.
create or replace view public.supplier_order_attempts as
select
  id as attempt_id,
  order_id,
  order_item_id,
  supplier_product_id,
  supplier_id,
  attempt_number,
  status,
  total_cost_cents,
  supplier_order_reference,
  message,
  created_at as attempted_at,
  responded_at
from public.supplier_orders;

-- ---------------------------------------------------------------------------
-- fulfillment_exceptions: the exception queue
-- ---------------------------------------------------------------------------
create table if not exists public.fulfillment_exceptions (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  order_item_id uuid references public.order_items(id) on delete cascade,
  supplier_product_id uuid references public.supplier_products(id) on delete set null,
  reason text not null check (reason in (
    'no_eligible_supplier', 'supplier_rejected', 'margin_below_floor',
    'payment_failed', 'stock_changed', 'sync_stale', 'other')),
  details text,
  status text not null default 'open' check (status in ('open', 'resolved')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create index if not exists fulfillment_exceptions_open_idx
  on public.fulfillment_exceptions(created_at)
  where status = 'open';

-- ---------------------------------------------------------------------------
-- supplier_events: audit log
-- ---------------------------------------------------------------------------
create table if not exists public.supplier_events (
  id uuid primary key default gen_random_uuid(),
  supplier_id uuid references public.suppliers(id) on delete set null,
  product_id uuid references public.products(id) on delete set null,
  supplier_product_id uuid references public.supplier_products(id) on delete set null,
  event_type text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists supplier_events_supplier_idx
  on public.supplier_events(supplier_id, created_at);

-- ---------------------------------------------------------------------------
-- Selection helpers
-- ---------------------------------------------------------------------------
-- True when a supplier mapping's data is fresh enough to trust for an order.
create or replace function public.supplier_product_is_fresh(sp public.supplier_products)
returns boolean
language sql
stable
as $$
  select sp.last_synced_at is not null
    and sp.sync_status = 'ok'
    and sp.last_synced_at >= now()
      - make_interval(mins => coalesce(s.sync_max_age_minutes, 1440))
  from public.suppliers s
  where s.id = sp.supplier_id;
$$;

-- Total landed cost for one unit from this supplier mapping.
create or replace function public.supplier_product_total_cost_cents(sp public.supplier_products)
returns integer
language sql
immutable
as $$
  select sp.cost_cents + sp.shipping_cents;
$$;

-- Pick the best eligible supplier for a product and quantity.
-- Eligibility first: supplier active, mapping approved, sync fresh, enough
-- unreserved stock, and the sale still clears the product's margin floor.
-- Scoring after that: reliability helps, total cost hurts, slow delivery
-- hurts, a stock buffer past the order helps (capped). Cheapest alone does
-- not win — a cheap supplier with 4 units and 8-day delivery loses to a
-- slightly dearer one with 120 units and 2-day delivery.
-- Returns no row when no supplier qualifies; the caller must then write a
-- fulfillment_exceptions row with reason 'no_eligible_supplier'.
create or replace function public.select_best_supplier(
  p_product_id uuid,
  p_quantity integer
)
returns table (
  supplier_product_id uuid,
  supplier_id uuid,
  total_cost_cents integer,
  delivery_days_max integer,
  reliability_score numeric,
  score numeric
)
language plpgsql
stable
as $$
begin
  return query
  select
    sp.id,
    sp.supplier_id,
    public.supplier_product_total_cost_cents(sp),
    sp.delivery_days_max,
    sp.reliability_score,
    (
      sp.reliability_score
      - (public.supplier_product_total_cost_cents(sp) / 100.0) * 2
      - coalesce(sp.delivery_days_max, 7) * 3
      + least(sp.stock_quantity - sp.reserved_quantity - p_quantity, 50) * 0.2
    ) as score
  from public.supplier_products sp
  join public.suppliers s on s.id = sp.supplier_id
  join public.products p on p.id = sp.product_id
  where sp.product_id = p_product_id
    and s.status = 'active'
    and sp.is_approved
    and public.supplier_product_is_fresh(sp)
    and (sp.stock_quantity - sp.reserved_quantity) >= p_quantity
    and p.price_cents > 0
    and (p.price_cents - public.supplier_product_total_cost_cents(sp)) * 100.0
        / p.price_cents >= p.min_margin_percent
  order by score desc
  limit 1;
end;
$$;

-- ---------------------------------------------------------------------------
-- Atomic reservation functions
-- ---------------------------------------------------------------------------
-- Reserve stock for an accepted order. Locks the mapping row, so two orders
-- cannot reserve the same last units. Raises an exception when there is not
-- enough unreserved stock; the caller catches that and writes an exception.
create or replace function public.reserve_supplier_inventory(
  p_order_id uuid,
  p_order_item_id uuid,
  p_supplier_product_id uuid,
  p_quantity integer,
  p_expires_minutes integer default 60
)
returns uuid
language plpgsql
as $$
declare
  v_available integer;
  v_product_id uuid;
  v_supplier_id uuid;
  v_reservation_id uuid;
begin
  select (stock_quantity - reserved_quantity), product_id, supplier_id
    into v_available, v_product_id, v_supplier_id
  from public.supplier_products
  where id = p_supplier_product_id
  for update;

  if v_available is null then
    raise exception 'supplier product % not found', p_supplier_product_id;
  end if;

  if v_available < p_quantity then
    raise exception 'insufficient stock: % available, % requested',
      v_available, p_quantity;
  end if;

  insert into public.inventory_reservations
    (order_id, order_item_id, supplier_product_id, product_id,
     supplier_id, quantity, expires_at)
  values
    (p_order_id, p_order_item_id, p_supplier_product_id, v_product_id,
     v_supplier_id, p_quantity,
     now() + make_interval(mins => p_expires_minutes))
  returning id into v_reservation_id;

  update public.supplier_products
    set reserved_quantity = reserved_quantity + p_quantity,
        updated_at = now()
  where id = p_supplier_product_id;

  return v_reservation_id;
end;
$$;

-- Release a reservation (order cancelled, supplier rejected, reservation
-- expired). Frees the held stock without touching on-hand stock.
create or replace function public.release_supplier_inventory(p_reservation_id uuid)
returns void
language plpgsql
as $$
declare
  v_row public.inventory_reservations;
begin
  select * into v_row
  from public.inventory_reservations
  where id = p_reservation_id
  for update;

  if v_row.id is null then
    raise exception 'reservation % not found', p_reservation_id;
  end if;

  if v_row.status <> 'reserved' then
    return;
  end if;

  update public.inventory_reservations
    set status = 'released', released_at = now()
  where id = p_reservation_id;

  update public.supplier_products
    set reserved_quantity = greatest(reserved_quantity - v_row.quantity, 0),
        updated_at = now()
  where id = v_row.supplier_product_id;
end;
$$;

-- Fulfill a reservation (supplier shipped). Moves the units out of both
-- reserved and on-hand stock.
create or replace function public.fulfill_supplier_reservation(p_reservation_id uuid)
returns void
language plpgsql
as $$
declare
  v_row public.inventory_reservations;
begin
  select * into v_row
  from public.inventory_reservations
  where id = p_reservation_id
  for update;

  if v_row.id is null then
    raise exception 'reservation % not found', p_reservation_id;
  end if;

  if v_row.status <> 'reserved' then
    return;
  end if;

  update public.inventory_reservations
    set status = 'fulfilled', released_at = now()
  where id = p_reservation_id;

  update public.supplier_products
    set stock_quantity = greatest(stock_quantity - v_row.quantity, 0),
        reserved_quantity = greatest(reserved_quantity - v_row.quantity, 0),
        updated_at = now()
  where id = v_row.supplier_product_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Admin views
-- ---------------------------------------------------------------------------
-- Inventory dashboard: one row per product with live stock, supplier cover
-- and sync health. stock_status: 'out_of_stock' when nothing is available,
-- 'low_stock' when fewer than 10 units are available, otherwise 'in_stock'.
create or replace view public.inventory_dashboard as
select
  p.id as product_id,
  p.name as product_name,
  p.sku,
  count(sp.id) as supplier_count,
  count(sp.id) filter (
    where sp.is_approved
      and public.supplier_product_is_fresh(sp)
  ) as eligible_supplier_count,
  coalesce(sum(sp.stock_quantity), 0)::integer as total_stock,
  coalesce(sum(sp.reserved_quantity), 0)::integer as total_reserved,
  coalesce(sum(sp.stock_quantity - sp.reserved_quantity), 0)::integer as available_stock,
  count(sp.id) filter (where sp.sync_status in ('stale', 'error')) as sync_problem_count,
  case
    when coalesce(sum(sp.stock_quantity - sp.reserved_quantity), 0) <= 0 then 'out_of_stock'
    when coalesce(sum(sp.stock_quantity - sp.reserved_quantity), 0) < 10 then 'low_stock'
    else 'in_stock'
  end as stock_status
from public.products p
left join public.supplier_products sp on sp.product_id = p.id
group by p.id, p.name, p.sku;

-- Supplier performance: order outcomes and sync health per supplier.
create or replace view public.supplier_performance as
select
  s.id as supplier_id,
  s.name as supplier_name,
  s.status,
  count(sp.id) as mapped_products,
  coalesce(avg(sp.reliability_score), 0)::numeric(5,2) as avg_reliability_score,
  coalesce(sum(sp.total_orders), 0)::integer as total_orders,
  coalesce(sum(sp.successful_orders), 0)::integer as successful_orders,
  coalesce(sum(sp.cancelled_orders), 0)::integer as cancelled_orders,
  count(sp.id) filter (where sp.sync_status in ('stale', 'error')) as sync_problem_count,
  count(sp.id) filter (where sp.id is not null and not public.supplier_product_is_fresh(sp)) as stale_mapping_count
from public.suppliers s
left join public.supplier_products sp on sp.supplier_id = s.id
group by s.id, s.name, s.status;

-- ---------------------------------------------------------------------------
-- Row Level Security: server/admin only, except customers reading their own
-- order exceptions.
-- ---------------------------------------------------------------------------
alter table public.supplier_products enable row level security;
alter table public.inventory_reservations enable row level security;
alter table public.supplier_orders enable row level security;
alter table public.fulfillment_exceptions enable row level security;
alter table public.supplier_events enable row level security;

-- supplier_products: public READ only, and only for approved mappings of
-- active products. No public writes: costs, stock and reliability are
-- written only by trusted server-side code (service role), never by a
-- public client. NOTE: this read policy exposes supplier costs to anyone
-- who can read the storefront — tighten it (admin/service-role only)
-- before launch if supplier pricing must stay private.
create policy "active supplier products are public" on public.supplier_products
for select to anon, authenticated using (
  is_approved
  and exists (select 1 from public.products p
              where p.id = product_id and p.status = 'active')
);

-- No public policies are provided for reservations, supplier_orders or
-- supplier_events. Those are read and written only by trusted server-side
-- code (service role), never by a public client.
create policy "customers read own order exceptions" on public.fulfillment_exceptions
for select to authenticated using (
  exists (select 1 from public.orders o
          where o.id = order_id and o.customer_user_id = auth.uid())
);

-- ---------------------------------------------------------------------------
-- Fixes flagged in 0001
-- ---------------------------------------------------------------------------
-- 1. A signed-in user must not be able to raise their own role. Role changes
--    are an admin/server action only. The service role (used by trusted
--    server code) is not blocked; ordinary signed-in users are.
create or replace function public.prevent_role_escalation()
returns trigger
language plpgsql
as $$
begin
  if old.role is distinct from new.role
     and current_setting('role', true) = 'authenticated' then
    raise exception 'role changes require an administrator';
  end if;
  return new;
end;
$$;

drop trigger if exists prevent_role_escalation on public.profiles;
create trigger prevent_role_escalation
before update of role on public.profiles
for each row execute function public.prevent_role_escalation();

-- 2. Create a profile row automatically when a user signs up, so sign-in
--    never lands on a missing profile. Role always starts as 'customer'.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
as $$
begin
  insert into public.profiles (id, display_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'display_name', new.email),
    'customer'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();
