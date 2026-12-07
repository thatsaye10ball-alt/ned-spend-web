-- NED SPEND migration 0004 — seller ownership + admin policies
-- Run in Supabase SQL Editor AFTER 0003_lock_supplier_costs.sql, on a fresh
-- project. Run once only. Run order: 0001, 0002, 0003, 0004.
--
-- UNTESTED — READ THIS FIRST:
--   These policies have NOT been run against a live database (no Supabase
--   project exists yet). They are written from the 0001–0003 schema and the
--   Supabase RLS model, and they were reviewed for the failure modes below,
--   but they MUST be tested with separate customer, seller and admin
--   accounts before any live transaction, and before any real seller data
--   goes in. If a policy behaves differently live, the safe failure is
--   "seller sees nothing / cannot save" (deny by default), not a leak —
--   but verify that explicitly. In particular, test:
--     1. A seller can create/edit ONLY their own store and their own
--        products, and CANNOT approve their own store or publish their
--        own products (status changes are blocked by the triggers below
--        unless the caller is an admin).
--     2. A seller CANNOT read another seller's products, orders or
--        supplier mappings, and CANNOT read any supplier costs.
--     3. A customer can read ONLY their own orders, and CANNOT insert
--        orders, order items or shipments directly (order creation stays
--        server-side only — there is deliberately NO insert policy for
--        orders/order_items/shipments; the service role bypasses RLS).
--     4. An admin can read/manage orders, customers, sellers and
--        supplier data, and the is_admin() check from 0003 is what
--        gates that.
--
-- What this adds:
--   * public.is_seller_owner(seller_id) — security-definer ownership check.
--   * Sellers: own store read/insert/update; status and owner changes are
--     blocked for non-admins by a trigger (a seller cannot approve
--     themselves or hand their store to someone else).
--   * Products: sellers read/write ONLY their own products; product
--     status changes are blocked for non-admins by a trigger (a seller
--     cannot publish their own listing — it stays pending_review until
--     an admin approves it). Admins manage all products. NED SPEND's own
--     supplier-direct products (seller_id null) are admin/service-role
--     only — sellers cannot touch them.
--   * Product images: sellers manage images only for their own products.
--   * Orders / order items / shipments: admins read/manage all; sellers
--     read only order items and shipments for their own products.
--   * Profiles / categories / suppliers / import jobs / exceptions /
--     supplier orders / reservations / events: admin read/manage as
--     listed; no new public access is granted anywhere.
--   * Nothing here weakens 0003: supplier_products stays admin-only,
--     and the selection/reservation functions stay service-role only.

-- ---------------------------------------------------------------------------
-- Helpers (depend on public.is_admin() from 0003)
-- ---------------------------------------------------------------------------
-- True when the caller owns this seller row. Security definer so the
-- sellers lookup is not blocked by sellers RLS; search_path is locked.
create or replace function public.is_seller_owner(p_seller_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.sellers s
    where s.id = p_seller_id and s.owner_user_id = auth.uid()
  );
$$;

-- ---------------------------------------------------------------------------
-- Triggers: non-admins cannot change protected status fields
-- ---------------------------------------------------------------------------
-- A seller must not approve their own store or transfer it, and must not
-- publish their own product. Admins (profiles.role = 'admin') and the
-- service role are not blocked; ordinary signed-in users are.
create or replace function public.prevent_seller_self_approval()
returns trigger
language plpgsql
as $$
begin
  -- Only ordinary signed-in users are blocked: the service role (trusted
  -- server code) and the database owner must still be able to change a
  -- store's status, e.g. an admin action run server-side.
  if (old.status is distinct from new.status
      or old.owner_user_id is distinct from new.owner_user_id)
     and current_setting('role', true) = 'authenticated'
     and not public.is_admin() then
    raise exception 'seller status and ownership changes require an administrator';
  end if;
  return new;
end;
$$;

drop trigger if exists prevent_seller_self_approval on public.sellers;
create trigger prevent_seller_self_approval
before update on public.sellers
for each row execute function public.prevent_seller_self_approval();

create or replace function public.prevent_product_status_self_approval()
returns trigger
language plpgsql
as $$
begin
  -- Only ordinary signed-in users are blocked: the service role (trusted
  -- server code) and the database owner must still be able to change a
  -- product's status, e.g. an admin action run server-side.
  if old.status is distinct from new.status
     and current_setting('role', true) = 'authenticated'
     and not public.is_admin() then
    raise exception 'product status changes require an administrator';
  end if;
  -- A seller must not move a product to another seller's store.
  if old.seller_id is distinct from new.seller_id
     and current_setting('role', true) = 'authenticated'
     and not public.is_admin() then
    raise exception 'product ownership changes require an administrator';
  end if;
  return new;
end;
$$;

drop trigger if exists prevent_product_status_self_approval on public.products;
create trigger prevent_product_status_self_approval
before update on public.products
for each row execute function public.prevent_product_status_self_approval();

-- ---------------------------------------------------------------------------
-- Sellers
-- ---------------------------------------------------------------------------
-- Owner reads their own store even while it is pending (the public policy
-- in 0001 only shows approved stores).
create policy "seller owner can read own store" on public.sellers
for select to authenticated using (owner_user_id = auth.uid());

-- Owner creates their own store, and only as pending (approval is admin-only).
create policy "seller owner can create own store" on public.sellers
for insert to authenticated
with check (owner_user_id = auth.uid() and status = 'pending');

-- Owner edits their own store's name/slug; status/owner changes are
-- blocked by the trigger above unless the caller is an admin.
create policy "seller owner can update own store" on public.sellers
for update to authenticated
using (owner_user_id = auth.uid())
with check (owner_user_id = auth.uid());

-- Admins manage all seller stores.
create policy "admins manage sellers" on public.sellers
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Products (seller-owned only; NED SPEND's own products are admin-only)
-- ---------------------------------------------------------------------------
create policy "seller can read own products" on public.products
for select to authenticated using (
  seller_id is not null and public.is_seller_owner(seller_id)
);

-- Sellers list only their own products. Supplier-direct products
-- (seller_id null) cannot be created by a seller at all.
create policy "seller can create own products" on public.products
for insert to authenticated
with check (
  seller_id is not null
  and public.is_seller_owner(seller_id)
);

-- Sellers edit their own products (name, price, stock, description).
-- Status and seller_id changes are blocked by the trigger above.
create policy "seller can update own products" on public.products
for update to authenticated
using (seller_id is not null and public.is_seller_owner(seller_id))
with check (seller_id is not null and public.is_seller_owner(seller_id));

create policy "seller can delete own products" on public.products
for delete to authenticated using (
  seller_id is not null and public.is_seller_owner(seller_id)
);

create policy "admins manage products" on public.products
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Product images (only for the seller's own products)
-- ---------------------------------------------------------------------------
create policy "seller can manage own product images" on public.product_images
for all to authenticated
using (
  exists (select 1 from public.products p
          where p.id = product_id
            and p.seller_id is not null
            and public.is_seller_owner(p.seller_id))
)
with check (
  exists (select 1 from public.products p
          where p.id = product_id
            and p.seller_id is not null
            and public.is_seller_owner(p.seller_id))
);

create policy "admins manage product images" on public.product_images
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Orders, order items, shipments — admin + owner-scoped seller reads.
-- NO insert/update/delete policies for customers: order creation is
-- trusted server-side code only (service role bypasses RLS). A customer
-- who tries to insert an order directly gets a denial, by design.
-- ---------------------------------------------------------------------------
create policy "admins manage orders" on public.orders
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy "admins read order items" on public.order_items
for select to authenticated using (public.is_admin());

-- Sellers see the order lines for their own products only.
create policy "seller can read own order items" on public.order_items
for select to authenticated using (
  seller_id is not null and public.is_seller_owner(seller_id)
);

create policy "admins read shipments" on public.shipments
for select to authenticated using (public.is_admin());

-- Sellers see shipments for orders that contain their own products.
create policy "seller can read own shipments" on public.shipments
for select to authenticated using (
  exists (select 1 from public.order_items oi
          where oi.order_id = shipments.order_id
            and oi.seller_id is not null
            and public.is_seller_owner(oi.seller_id))
);

-- ---------------------------------------------------------------------------
-- Profiles, categories, suppliers, import jobs, exceptions, audit tables
-- ---------------------------------------------------------------------------
-- Admins can read all customer profiles (for support and order lookup).
-- Customers still read only their own profile (0001 policy).
create policy "admins read profiles" on public.profiles
for select to authenticated using (public.is_admin());

-- Admins manage categories; the public only reads active ones (0001).
create policy "admins manage categories" on public.categories
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

-- Suppliers and import jobs are admin-only. No public policies exist,
-- so every other role gets nothing.
create policy "admins manage suppliers" on public.suppliers
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy "admins manage import jobs" on public.import_jobs
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

-- Admins manage the exception queue; customers still read only their own
-- order's exceptions (0002 policy).
create policy "admins manage fulfillment exceptions" on public.fulfillment_exceptions
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

-- Admins read the supplier audit trail; nobody else does.
create policy "admins read supplier orders" on public.supplier_orders
for select to authenticated using (public.is_admin());

create policy "admins read inventory reservations" on public.inventory_reservations
for select to authenticated using (public.is_admin());

create policy "admins read supplier events" on public.supplier_events
for select to authenticated using (public.is_admin());

-- Admins can remove a review (abuse/spam); customers create their own
-- reviews (0001) and the public reads them (0001).
create policy "admins delete reviews" on public.reviews
for delete to authenticated using (public.is_admin());
