-- NED SPEND migration 0008 — pre-launch RLS hardening. APPLIED + VERIFIED 2026-12-11.
-- Apply in Supabase SQL Editor only after review + backup, then test
-- with separate customer/seller/admin accounts (see docs/GO_LIVE_CHECKLIST.md).
--
-- Fixes found in the 2026-12-11 pre-live audit:
--  1. Seller could INSERT a product already 'active' (0004 trigger only
--     blocks status changes on UPDATE), self-publishing without admin
--     approval — and even before their store was approved.
--  2. Any signed-in user could review any product (fake-review hole);
--     reviews must come from a verified purchase.
--  3. handle_new_user() is security definer without a locked
--     search_path (0002).

-- 1. Seller product insert: own store, approved store, unpublished only.
drop policy if exists "seller can create own products" on public.products;
create policy "seller can create own products" on public.products
for insert to authenticated
with check (
  seller_id is not null
  and public.is_seller_owner(seller_id)
  and status in ('draft', 'pending_review')
  and exists (select 1 from public.sellers s
              where s.id = seller_id and s.status = 'approved')
);

-- 2. Reviews only from verified purchasers of that product.
drop policy if exists "customers create own reviews" on public.reviews;
create policy "verified purchasers create own reviews" on public.reviews
for insert to authenticated
with check (
  customer_user_id = auth.uid()
  and exists (
    select 1 from public.order_items oi
    join public.orders o on o.id = oi.order_id
    where oi.product_id = reviews.product_id
      and o.customer_user_id = auth.uid()
      and o.status in ('delivered', 'completed')
  )
);

-- 3. Lock search_path on the signup trigger function.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, role)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', new.email), 'customer')
  on conflict (id) do nothing;
  return new;
end;
$$;

-- 4. Return requests: order_item_id must belong to the same order.
-- (0007 checked the order was the customer's, but not that the item
-- row belonged to that order.)
drop policy if exists "customers open own return requests" on public.returns;
create policy "customers open own return requests" on public.returns
for insert to authenticated
with check (
  customer_user_id = auth.uid()
  and status = 'pending_review'
  and refund_cents is null
  and admin_note is null
  and reviewed_at is null
  and exists (select 1 from public.orders o
              where o.id = returns.order_id
                and o.customer_user_id = auth.uid())
  and (
    order_item_id is null
    or exists (select 1 from public.order_items oi
               where oi.id = returns.order_item_id
                 and oi.order_id = returns.order_id)
  )
);

-- Verification after applying (SQL Editor):
--   select polname, polrelid::regclass from pg_policy
--   where polname in ('seller can create own products',
--     'verified purchasers create own reviews',
--     'customers open own return requests');
--   -- expect 3 rows. Then run docs/RLS_TEST_PLAN.md account matrix.
