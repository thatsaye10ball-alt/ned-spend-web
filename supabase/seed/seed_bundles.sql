-- NED SPEND seed data — the 6 researched bundles.
-- Run ONCE, on a fresh project, AFTER 0001 and 0002. Optional: the
-- storefront shows these bundles from lib/seed-catalog.ts even without
-- this file; this file puts the same seed data into Supabase so the live
-- catalog path (fetchActiveProducts) and the selection engine have rows
-- to work with.
--
-- SEED DATA, NOT LIVE DATA. Retail prices are page-verified comps from
-- Dec 2026 research. Supplier costs are AliExpress/Alibaba single-unit
-- prices from that research, BEFORE shipping and duty unless a shipping
-- figure is shown — not verified live prices, and some were estimates.
-- Stock, delivery days and reliability figures are ILLUSTRATIVE
-- PLACEHOLDERS; the research gave costs, not stock or delivery times.
-- Replace with a live supplier feed (import_jobs + sync worker) before
-- taking real orders. Bundle contents are generic equivalents under
-- NED SPEND, not the brand-name comp products.

-- Seed suppliers (manual integration until a real feed is connected).
insert into public.suppliers (id, name, integration_type, status) values
  ('a0000000-0000-4000-8000-00000000000a', 'Seed Supplier A', 'manual', 'active'),
  ('a0000000-0000-4000-8000-00000000000b', 'Seed Supplier B', 'manual', 'active'),
  ('a0000000-0000-4000-8000-00000000000c', 'Seed Supplier C', 'manual', 'active')
on conflict (id) do nothing;

-- The 6 bundles, active so the storefront can read them.
insert into public.products
  (id, supplier_id, category_id, sku, name, slug, description,
   price_cents, compare_at_price_cents, currency, inventory_quantity,
   status, min_margin_percent)
values
  ('b0000001-0000-4000-8000-000000000001',
   'a0000000-0000-4000-8000-00000000000a',
   (select id from public.categories where slug = 'car-accessories'),
   'NED-TRUNK-001', 'Trunk Command Kit', 'trunk-command-kit',
   'Collapsible trunk organizer + cargo net organizer.',
   4499, 4799, 'USD', 324, 'active', 50.00),
  ('b0000002-0000-4000-8000-000000000002',
   'a0000000-0000-4000-8000-00000000000a',
   (select id from public.categories where slug = 'car-accessories'),
   'NED-CABIN-001', 'Cabin Clean & Organize Kit', 'cabin-clean-organize-kit',
   'Seat-back organizer + seat gap filler + interior cleaner.',
   3999, 4458, 'USD', 300, 'active', 50.00),
  ('b0000003-0000-4000-8000-000000000003',
   'a0000000-0000-4000-8000-00000000000a',
   (select id from public.categories where slug = 'pet-supplies'),
   'NED-FUR-001', 'Fur-Free Home Kit', 'fur-free-home-kit',
   'Pet hair roller + removal glove + deshedding brush.',
   3999, 4376, 'USD', 376, 'active', 50.00),
  ('b0000004-0000-4000-8000-000000000004',
   'a0000000-0000-4000-8000-00000000000a',
   (select id from public.categories where slug = 'pet-supplies'),
   'NED-PETCAR-001', 'Pet Car Travel Cleanup Kit', 'pet-car-travel-cleanup-kit',
   'Pet car seat cover + slicker brush + stain remover spray.',
   5499, 6136, 'USD', 255, 'active', 50.00),
  ('b0000005-0000-4000-8000-000000000005',
   'a0000000-0000-4000-8000-00000000000a',
   (select id from public.categories where slug = 'home-kitchen'),
   'NED-UNDERBED-001', 'Seasonal Under-Bed Storage Set', 'seasonal-under-bed-storage-set',
   'Vacuum compression bags + underbed bin + closet storage bags.',
   4199, 4200, 'USD', 304, 'active', 50.00),
  ('b0000006-0000-4000-8000-000000000006',
   'a0000000-0000-4000-8000-00000000000a',
   (select id from public.categories where slug = 'home-kitchen'),
   'NED-CLOSET-001', 'Closet Refresh Kit', 'closet-refresh-kit',
   'Fabric storage bins + hanging closet organizer + drawer organizers.',
   4799, 4800, 'USD', 8, 'active', 50.00)
on conflict (slug) do nothing;

-- Supplier offers per bundle. Primary offer (Seed Supplier A) carries the
-- researched cost. Alternates are illustrative, so the selection engine
-- has more than one supplier to rank. inventory_quantity on products
-- above equals total available stock across the offers below.
insert into public.supplier_products
  (id, product_id, supplier_id, supplier_product_id, supplier_sku,
   cost_cents, shipping_cents, delivery_days_min, delivery_days_max,
   stock_quantity, reserved_quantity, last_synced_at, sync_status,
   reliability_score, cancellation_rate, is_approved)
values
  -- Trunk Command Kit: C wins (fast + reliable, despite higher cost).
  ('c0000001-0000-4000-8000-000000000001', 'b0000001-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-00000000000a', 'SEED-A-TRUNK-001', 'SEED-TRUNK-A', 916, 0, 7, 12, 120, 0, now() - interval '2 hours', 'ok', 82, 0.04, true),
  ('c0000002-0000-4000-8000-000000000002', 'b0000001-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-00000000000b', 'SEED-B-TRUNK-001', 'SEED-TRUNK-B', 780, 150, 8, 14, 4, 0, now() - interval '2 hours', 'ok', 68, 0.12, true),
  ('c0000003-0000-4000-8000-000000000003', 'b0000001-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-00000000000c', 'SEED-C-TRUNK-001', 'SEED-TRUNK-C', 1050, 100, 2, 4, 200, 0, now() - interval '2 hours', 'ok', 94, 0.01, true),
  -- Cabin Clean & Organize Kit: A wins (B out of stock, C stale).
  ('c0000004-0000-4000-8000-000000000004', 'b0000002-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-00000000000a', 'SEED-A-CABIN-001', 'SEED-CABIN-A', 561, 0, 7, 12, 120, 0, now() - interval '2 hours', 'ok', 82, 0.04, true),
  ('c0000005-0000-4000-8000-000000000005', 'b0000002-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-00000000000b', 'SEED-B-CABIN-001', 'SEED-CABIN-B', 480, 100, 9, 15, 0, 0, now() - interval '2 hours', 'ok', 65, 0.15, true),
  ('c0000006-0000-4000-8000-000000000006', 'b0000002-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-00000000000c', 'SEED-C-CABIN-001', 'SEED-CABIN-C', 640, 100, 2, 5, 180, 0, now() - interval '3 days', 'stale', 93, 0.02, true),
  -- Fur-Free Home Kit: C wins.
  ('c0000007-0000-4000-8000-000000000007', 'b0000003-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-00000000000a', 'SEED-A-FUR-001', 'SEED-FUR-A', 780, 0, 7, 12, 150, 0, now() - interval '2 hours', 'ok', 84, 0.03, true),
  ('c0000008-0000-4000-8000-000000000008', 'b0000003-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-00000000000b', 'SEED-B-FUR-001', 'SEED-FUR-B', 660, 120, 8, 14, 6, 0, now() - interval '2 hours', 'ok', 70, 0.10, true),
  ('c0000009-0000-4000-8000-000000000009', 'b0000003-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-00000000000c', 'SEED-C-FUR-001', 'SEED-FUR-C', 890, 80, 2, 4, 220, 0, now() - interval '2 hours', 'ok', 95, 0.01, true),
  -- Pet Car Travel Cleanup Kit: A wins (C has a sync error).
  ('c0000010-0000-4000-8000-000000000010', 'b0000004-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-00000000000a', 'SEED-A-PETCAR-001', 'SEED-PETCAR-A', 1505, 0, 7, 12, 90, 0, now() - interval '2 hours', 'ok', 83, 0.04, true),
  ('c0000011-0000-4000-8000-000000000011', 'b0000004-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-00000000000b', 'SEED-B-PETCAR-001', 'SEED-PETCAR-B', 1320, 200, 9, 15, 5, 0, now() - interval '2 hours', 'ok', 69, 0.11, true),
  ('c0000012-0000-4000-8000-000000000012', 'b0000004-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-00000000000c', 'SEED-C-PETCAR-001', 'SEED-PETCAR-C', 1700, 100, 3, 5, 160, 0, now() - interval '5 hours', 'error', 93, 0.02, true),
  -- Seasonal Under-Bed Storage Set: C wins.
  ('c0000013-0000-4000-8000-000000000013', 'b0000005-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-00000000000a', 'SEED-A-UNDERBED-001', 'SEED-UNDERBED-A', 1312, 0, 7, 12, 110, 0, now() - interval '2 hours', 'ok', 81, 0.05, true),
  ('c0000014-0000-4000-8000-000000000014', 'b0000005-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-00000000000b', 'SEED-B-UNDERBED-001', 'SEED-UNDERBED-B', 1150, 150, 8, 14, 4, 0, now() - interval '2 hours', 'ok', 67, 0.13, true),
  ('c0000015-0000-4000-8000-000000000015', 'b0000005-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-00000000000c', 'SEED-C-UNDERBED-001', 'SEED-UNDERBED-C', 1490, 90, 2, 4, 190, 0, now() - interval '2 hours', 'ok', 94, 0.01, true),
  -- Closet Refresh Kit: A wins; only 8 units available in total (low stock).
  ('c0000016-0000-4000-8000-000000000016', 'b0000006-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-00000000000a', 'SEED-A-CLOSET-001', 'SEED-CLOSET-A', 2139, 0, 7, 12, 5, 0, now() - interval '2 hours', 'ok', 82, 0.04, true),
  ('c0000017-0000-4000-8000-000000000017', 'b0000006-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-00000000000b', 'SEED-B-CLOSET-001', 'SEED-CLOSET-B', 1950, 100, 9, 14, 3, 0, now() - interval '2 hours', 'ok', 70, 0.10, true),
  ('c0000018-0000-4000-8000-000000000018', 'b0000006-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-00000000000c', 'SEED-C-CLOSET-001', 'SEED-CLOSET-C', 2460, 200, 2, 4, 0, 0, now() - interval '2 hours', 'ok', 94, 0.01, true)
on conflict (product_id, supplier_id, supplier_sku) where supplier_sku is not null do nothing;
