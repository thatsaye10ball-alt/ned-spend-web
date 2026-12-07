-- NED SPEND marketplace foundation
-- Run in Supabase SQL Editor after creating your project.
-- This is a starting schema. Review policies and test with separate customer,
-- seller, and admin accounts before production use.

create extension if not exists pgcrypto;

create type public.user_role as enum ('customer', 'seller', 'admin');
create type public.product_status as enum ('draft', 'pending_review', 'active', 'rejected', 'archived');
create type public.seller_status as enum ('pending', 'approved', 'suspended', 'rejected');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  role public.user_role not null default 'customer',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.sellers (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null unique references public.profiles(id) on delete restrict,
  store_name text not null,
  slug text not null unique,
  status public.seller_status not null default 'pending',
  created_at timestamptz not null default now()
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  sort_order integer not null default 0,
  is_active boolean not null default true
);

create table public.suppliers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  integration_type text not null check (integration_type in ('manual', 'csv', 'xml', 'api')),
  status text not null default 'pending' check (status in ('pending', 'active', 'paused')),
  created_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid references public.sellers(id) on delete restrict,
  supplier_id uuid references public.suppliers(id) on delete restrict,
  category_id uuid references public.categories(id) on delete set null,
  sku text,
  name text not null,
  slug text not null unique,
  description text,
  price_cents integer not null check (price_cents >= 0),
  compare_at_price_cents integer check (compare_at_price_cents is null or compare_at_price_cents >= 0),
  currency char(3) not null default 'USD',
  inventory_quantity integer not null default 0 check (inventory_quantity >= 0),
  status public.product_status not null default 'pending_review',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (seller_id is not null or supplier_id is not null)
);

create unique index products_supplier_sku_unique
  on public.products(supplier_id, sku)
  where supplier_id is not null and sku is not null;

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  image_url text not null,
  alt_text text,
  sort_order integer not null default 0
);

create table public.import_jobs (
  id uuid primary key default gen_random_uuid(),
  supplier_id uuid not null references public.suppliers(id) on delete restrict,
  status text not null default 'queued' check (status in ('queued', 'running', 'completed', 'failed', 'needs_review')),
  source_name text,
  total_rows integer not null default 0,
  imported_rows integer not null default 0,
  rejected_rows integer not null default 0,
  error_summary text,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  customer_user_id uuid not null references public.profiles(id) on delete restrict,
  order_number text not null unique,
  status text not null default 'pending_payment',
  currency char(3) not null default 'USD',
  subtotal_cents integer not null default 0,
  shipping_cents integer not null default 0,
  tax_cents integer not null default 0,
  total_cents integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete restrict,
  seller_id uuid references public.sellers(id) on delete restrict,
  quantity integer not null check (quantity > 0),
  unit_price_cents integer not null check (unit_price_cents >= 0)
);

create table public.shipments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  carrier text,
  tracking_number text,
  tracking_url text,
  status text not null default 'awaiting_fulfillment',
  updated_at timestamptz not null default now()
);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  customer_user_id uuid not null references public.profiles(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  review_text text,
  created_at timestamptz not null default now(),
  unique(product_id, customer_user_id)
);

-- Seed the initial NED SPEND categories.
insert into public.categories (name, slug, sort_order) values
 ('Electronics & Accessories','electronics-accessories',1),
 ('Home & Kitchen','home-kitchen',2),
 ('Beauty & Personal Care','beauty-personal-care',3),
 ('Fashion & Accessories','fashion-accessories',4),
 ('Pet Supplies','pet-supplies',5),
 ('Toys & Games','toys-games',6),
 ('Car Accessories','car-accessories',7),
 ('Sports & Fitness','sports-fitness',8)
on conflict (slug) do nothing;

-- Enable Row Level Security on all user-facing tables.
alter table public.profiles enable row level security;
alter table public.sellers enable row level security;
alter table public.categories enable row level security;
alter table public.suppliers enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.import_jobs enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.shipments enable row level security;
alter table public.reviews enable row level security;

-- Profiles: users can read/update their own profile. Role changes must be
-- handled by a trusted server/admin process, never by a public client.
create policy "profile owner can read" on public.profiles
for select to authenticated using (id = auth.uid());
create policy "profile owner can update basic profile" on public.profiles
for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- Categories are publicly readable; only trusted server/admin processes write them.
create policy "active categories are public" on public.categories
for select to anon, authenticated using (is_active = true);

-- Approved seller stores are publicly readable.
create policy "approved sellers are public" on public.sellers
for select to anon, authenticated using (status = 'approved');

-- Products: only active listings are public.
create policy "active products are public" on public.products
for select to anon, authenticated using (status = 'active');

create policy "active product images are public" on public.product_images
for select to anon, authenticated using (
  exists (select 1 from public.products p where p.id = product_id and p.status = 'active')
);

-- Customers can read only their own orders and related order data.
create policy "customers read own orders" on public.orders
for select to authenticated using (customer_user_id = auth.uid());

create policy "customers read own order items" on public.order_items
for select to authenticated using (
  exists (select 1 from public.orders o where o.id = order_id and o.customer_user_id = auth.uid())
);

create policy "customers read own shipments" on public.shipments
for select to authenticated using (
  exists (select 1 from public.orders o where o.id = order_id and o.customer_user_id = auth.uid())
);

-- Public reviews are readable; creation is restricted to the authenticated reviewer.
create policy "reviews are public" on public.reviews
for select to anon, authenticated using (true);
create policy "customers create own reviews" on public.reviews
for insert to authenticated with check (customer_user_id = auth.uid());

-- No public write policies are intentionally provided for products, suppliers,
-- import jobs, orders, or payouts. Those operations require trusted server-side
-- authorization and validation.
