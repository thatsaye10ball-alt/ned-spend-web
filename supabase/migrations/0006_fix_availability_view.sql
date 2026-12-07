-- NED SPEND migration 0006 — fix product_availability for visitors
-- Run in Supabase SQL Editor AFTER 0005. Run once only.
--
-- Why (found 2026-12-07, live check):
--   After 0005, anon can read products and categories, and anon is
--   correctly denied supplier_products. But product_availability
--   (the public-safe view from 0003) failed with
--   "permission denied for table suppliers". The view itself is
--   security_invoker = false, so it runs as its owner — but it calls
--   public.supplier_product_is_fresh(), which was NOT security
--   definer: that helper reads public.suppliers to check the sync
--   max age, and anon has no grant on suppliers, so the whole view
--   failed for visitors.
--
-- Fix: make supplier_product_is_fresh() security definer with a
-- locked search_path, so it can do its one lookup (sync max age for
-- the supplier of the row it was given) without exposing any
-- supplier data to the caller. The helper returns only a boolean
-- for a row the caller could already see via the view, so it leaks
-- nothing. supplier_product_total_cost_cents() needs no change:
-- it is immutable and touches no tables.
create or replace function public.supplier_product_is_fresh(sp public.supplier_products)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select sp.last_synced_at is not null
    and sp.sync_status = 'ok'
    and sp.last_synced_at >= now() - make_interval(mins => coalesce(s.sync_max_age_minutes, 1440))
  from public.suppliers s
  where s.id = sp.supplier_id;
$$;
