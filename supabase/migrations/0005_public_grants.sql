-- NED SPEND migration 0005 — table-level grants for anon / authenticated
-- Run in Supabase SQL Editor AFTER 0001-0004. Run once only.
--
-- Why this is needed (found 2026-12-07, live check):
--   Tables created by 0001 via the SQL Editor have RLS policies
--   ("active products are public", etc.) but NO table-level GRANTs.
--   Supabase only auto-grants tables created in its Table Editor UI.
--   Without a GRANT, anon/authenticated get
--   "permission denied for table products" (42501) even though a policy
--   would allow the row. RLS still enforces row-level rules: a GRANT
--   only opens the table, the policies decide which rows each role
--   can actually see or change. So granting authenticated broad
--   table access is safe — e.g. supplier_products stays admin-only
--   via its 0003 policy, and order inserts stay server-side only
--   because there is deliberately no insert policy for them.
--
--   Public (anon) reads — exactly the tables 0001 made public:
grant select on public.categories to anon;
grant select on public.sellers to anon;
grant select on public.products to anon;
grant select on public.product_images to anon;
grant select on public.reviews to anon;
-- product_availability view grant already exists from 0003.
--
-- Signed-in users: table access so the 0001-0004 policies can apply.
-- RLS policies (not these grants) decide what each user may do.
grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.sellers to authenticated;
grant select, insert, update, delete on public.categories to authenticated;
grant select, insert, update, delete on public.suppliers to authenticated;
grant select, insert, update, delete on public.products to authenticated;
grant select, insert, update, delete on public.product_images to authenticated;
grant select, insert, update, delete on public.import_jobs to authenticated;
grant select, insert, update, delete on public.orders to authenticated;
grant select, insert, update, delete on public.order_items to authenticated;
grant select, insert, update, delete on public.shipments to authenticated;
grant select, insert, update, delete on public.reviews to authenticated;
grant select, insert, update, delete on public.supplier_products to authenticated;
grant select, insert, update, delete on public.inventory_reservations to authenticated;
grant select, insert, update, delete on public.supplier_orders to authenticated;
grant select, insert, update, delete on public.fulfillment_exceptions to authenticated;
grant select, insert, update, delete on public.supplier_events to authenticated;
