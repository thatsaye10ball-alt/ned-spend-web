# Template sources — NED SPEND look rebuild (2026-12-07)

The user asked for the storefront look to come from free templates
("take it all"). Three MIT-licensed templates were studied as
read-only references in /tmp (never copied into the project, never
committed). **No template was installed and the NED SPEND app was not
replaced** — only their look and patterns were taken and reimplemented
in our existing Next.js 14 + Tailwind 3.4 + shadcn-style codebase,
keeping our Supabase catalog, order engine, pricing, fulfillment,
auth, and all business rules intact.

## 1. Shopco — Next E-commerce Shopco

- Repo: https://github.com/mohammadoftadeh/next-ecommerce-shopco
- Live demo: https://next-ecommerce-shopco.vercel.app
- License: MIT — Copyright (c) 2020 Mohammad Oftadeh
- Stack: Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui,
  Framer Motion, Redux Toolkit. Built from a professional Figma design.

Taken from Shopco:
- Square product image tile with rounded corners (13–20px) and the
  image zooming on hover (scale 1.1 over 500ms) — see
  `components/product-card.tsx` and `.card-art` / `.card-emoji` in
  `app/globals.css`.
- Price row: bold price + strikethrough compare-at + red discount
  pill (`bg-[#FF3333]/10 text-[#FF3333]`, rounded-full).
- Centered section titles in a big display font with a pill "View
  all" outline button — see `components/section-header.tsx`.
- Hero with a big display headline plus a stat row with vertical
  separators — the stats here are real catalog numbers only
  (products in stock, departments with products, live deals).
- Shop-page filter panel as labelled sections (Search, Price, Sort,
  Availability) — see `app/category/[slug]/CategoryClient.tsx`.
- Product page layout: two-column (gallery left, info right) with a
  details section below — see `app/product/[slug]/page.tsx`.

NOT taken: Shopco's ratings and reviews (we have no real reviews —
nothing fake is shown), its Redux cart, its fashion imagery, and its
fonts (we keep DM Sans / Manrope).

## 2. Vercel Commerce — Next.js Commerce

- Repo: https://github.com/vercel/commerce
- Live demo: https://demo.vercel.store
- License: MIT — Copyright (c) 2025 Vercel, Inc.
- Stack: Next.js App Router, React Server Components, Tailwind CSS.
  Shopify is the default commerce backend.

Taken from Vercel Commerce:
- Three-item featured grid: one large tile plus two half tiles —
  used for Featured Collections on the homepage.
- Minimal, clean storefront: thin borders, lots of whitespace, no
  heavy shadow at rest, lift on hover.
- Cart modal pattern: slide-in drawer from the right over a blurred
  backdrop, "My Cart" header, line items with thumb + quantity
  stepper + remove, subtotal, checkout button — see the cart drawer
  in `app/HomeClient.tsx` and the slide-in keyframes in
  `app/globals.css`.
- Clean order summary rows with a thumbnail per line — see
  `app/checkout/CheckoutClient.tsx`.

NOT taken: the Shopify backend (our catalog is Supabase), the
Shopify cart/cookie flow, or any Shopify code.

## 3. OneStopShop — free Next.js online marketplace

- Repo: https://github.com/jackblatch/OneStopShop
- Live demo: https://onestopshop.jackblatch.com
- License: MIT — Copyright (c) 2023 @jackblatch
- Stack: Next.js 13 App Router, Tailwind CSS, shadcn/ui, Drizzle ORM,
  PlanetScale MySQL, Clerk auth, Stripe Connect.

Taken from OneStopShop:
- Marketplace touches: product cards with Quick View + Add to cart
  side by side (our card has "View details" + Add to cart), and
  link-only cards for related products (its `hideButtonActions`
  pattern) — see `components/product-card.tsx` and the "You may also
  like" row on product pages.
- Homepage feature banners in a 3-column row (Free Shipping /
  24-7 Support / Best prices) — our trust bar uses the same shape
  with honest copy (support and tracking labelled as coming).
- Seller presentation: the storefront names the seller context
  where it exists (our seller center and supplier dashboard are
  unchanged).

NOT taken: its Drizzle/PlanetScale database, Clerk auth, UploadThing
uploads, or Stripe Connect wiring (our auth is Supabase Auth,
payments stay disabled until Stripe is connected).

## What did not change

- Locked brand: blue #247DE8, white, the user's teddy-bear logo
  (`public/ned-spend-logo.png`) top left with the NED SPEND
  wordmark.
- Same homepage section order; same routes; same behaviour.
- Homepage and checkout stay server components fetching the live
  catalog before first render (no flicker).
- No fake ratings, review counts or sales numbers; no supplier
  costs in client code; checkout payment stays disabled.
- Product art tiles are real image slots holding the seed emoji art
  for now — real supplier photographs slot into the same tiles
  later; no fake product photos were generated.
