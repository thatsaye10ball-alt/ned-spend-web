-- NED SPEND migration 0003 — lock supplier costs to admin / service role only
-- Run in Supabase SQL Editor AFTER 0002_supplier_selection.sql, on a fresh
-- project. Run once only. If 0002 was already run, this fixes it in place;
-- if nothing has been run yet, apply 0001, then 0002, then this file.
--
-- What this fixes (the flag left in 0002):
--   0002 gave anyone with the publishable key read access to
--   supplier_products through its "active supplier products are public"
--   policy — cost_cents, shipping_cents, reliability_score and stock for
--   every active product. Supplier pricing is NED SPEND's margin; it must
--   not be public. The storefront never needed those rows: it reads
--   products, and the admin page reads seed data until the live dashboard
--   is wired. So nothing in the app changes behaviour.
--
-- What this does:
--   1. Drops the public read policy on supplier_products and replaces it
--      with admin-only policies. Only a signed-in user whose
--      profiles.role = 'admin' can read or write supplier_products.
--      The service role bypasses RLS, so the sync worker and order
--      engine (server-side, service-role key) are unaffected.
--   2. Locks the operational functions to the service role. Supabase
--      exposes public functions over its API, so leaving
--      select_best_supplier() and the reserve/release/fulfil functions
--      callable by anon/authenticated would let anyone reserve stock or
--      read supplier costs through the function results. Only trusted
--      server code may call them now. The two read-only helpers stay
--      callable: they take a row the caller must already be allowed to
--      read, so they leak nothing on their own.
--   3. Adds product_availability, a public-safe view for the storefront:
--      product_id, available_stock, fastest delivery days, in_stock.
--      No costs, no supplier names or ids, no reliability scores. It is
--      a security-definer view so it works for visitors even though the
--      underlying table is now admin-only.
--   4. inventory_dashboard and supplier_performance stay invoker views:
--      they now return rows only to admins (visitors see empty
--      aggregates), which is what an admin dashboard wants.
--
-- Still not production-ready: the sync worker, seller ownership policies,
-- checkout/payment verification and security testing are still to come.
-- Seller-scoped reads of their own supplier mappings belong in a later
-- migration; until then, sellers get nothing from supplier_products.

-- ---------------------------------------------------------------------------
-- Admin check
-- ---------------------------------------------------------------------------
-- True when the caller is a signed-in admin. Security definer so the
-- profiles lookup is not blocked by profiles RLS; search_path is locked
-- so the function cannot be redirected at runtime.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  );
$$;

-- Anyone may call the check itself; it returns false for visitors and
-- non-admins, and reveals nothing either way.
grant execute on function public.is_admin() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 1. supplier_products: admin-only
-- ---------------------------------------------------------------------------
drop policy if exists "active supplier products are public"
  on public.supplier_products;

-- Admins can read and write supplier mappings. No other policy exists on
-- this table, so every other role gets nothing from it.
create policy "admins manage supplier products" on public.supplier_products
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- 2. Operational functions: service role only
-- ---------------------------------------------------------------------------
-- Supabase exposes functions in the public schema over its API. Revoke
-- them from everyone, then grant only to the service role used by trusted
-- server code (sync worker, order engine). The database owner keeps
-- access; the app's browser client never calls these directly.
revoke execute on function public.select_best_supplier(uuid, integer) from public;
revoke execute on function public.reserve_supplier_inventory(uuid, uuid, uuid, integer, integer) from public;
revoke execute on function public.release_supplier_inventory(uuid) from public;
revoke execute on function public.fulfill_supplier_reservation(uuid) from public;

grant execute on function public.select_best_supplier(uuid, integer) to service_role;
grant execute on function public.reserve_supplier_inventory(uuid, uuid, uuid, integer, integer) to service_role;
grant execute on function public.release_supplier_inventory(uuid) to service_role;
grant execute on function public.fulfill_supplier_reservation(uuid) to service_role;

-- The two read-only helpers stay callable by any signed-in user. They take
-- a supplier_products row as input, and a caller can only obtain such a
-- row by passing RLS — which now means admin only — so they expose no
-- cost to anyone who could not already read it. The admin views and the
-- selection function rely on them.
--   public.supplier_product_is_fresh(public.supplier_products)
--   public.supplier_product_total_cost_cents(public.supplier_products)

-- ---------------------------------------------------------------------------
-- 3. Public-safe availability view for the storefront
-- ---------------------------------------------------------------------------
-- One row per active product: how many units are available from eligible
-- suppliers, and the fastest delivery estimate. No cost, shipping cost,
-- supplier identity, reliability or cancellation data of any kind.
-- Security-definer view (security_invoker = false) so visitors can read
-- it even though supplier_products is now admin-only; the view itself
-- only exposes the four safe columns below.
create or replace view public.product_availability
with (security_invoker = false) as
select
  p.id as product_id,
  coalesce(sum(sp.stock_quantity - sp.reserved_quantity), 0)::integer as available_stock,
  min(sp.delivery_days_max) as fastest_delivery_days_max,
  coalesce(sum(sp.stock_quantity - sp.reserved_quantity), 0) > 0 as in_stock
from public.products p
left join public.supplier_products sp
  on sp.product_id = p.id
  and sp.is_approved
  and public.supplier_product_is_fresh(sp)
  and exists (
    select 1 from public.suppliers s
    where s.id = sp.supplier_id and s.status = 'active'
  )
where p.status = 'active'
group by p.id;

revoke all on public.product_availability from public;
grant select on public.product_availability to anon, authenticated;
