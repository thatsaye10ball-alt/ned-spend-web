# NED SPEND — design references (Vercel is the main store)

Decision 2026-12-11: **Vercel (`ned-spend-web.vercel.app`) is the main
store.** Base44 and Framer are design references / backups only — fixes
land in this repo first so they never split.

## Base44 (reference)

- Uni-Form Works clone, rebranded NED SPEND, in the
  Nedspend689@gmail.com workspace, unpublished:
  https://app.base44.com/apps/6b1c198daab36d4f4ce578a3/editor/preview
- Keep its UI design mostly the same: layout, typography, spacing,
  hero style, collection sections, Shop the Look, New Arrivals,
  product cards. Blue `#1769C2` / navy `#14243A` / light `#F3F7FC`,
  teddy logo top-left, nine departments Home/Pet/Car first.
- Earlier Base44 app (Thatsaye10ball@gmail.com, Phase 1 blueprint):
  https://app.base44.com/apps/6b1bfa6e911b7edfee9dea47/editor/preview
- Credits hit 0 on the free tier; no upgrade bought. Checkout off
  until Stripe; demo listings are not real supplier products.

## Framer (reference)

- Homepage template, free preview: https://nedspend.framer.website
  (project in Nedspend689@gmail.com workspace).
- Announcement bar, pill search header, Browse Categories sidebar,
  hero, commitments strip, Lightning Deals, category tiles, dense
  product grids, collections, how-it-works, footer.
- Design template only: no commerce/cart/checkout/supplier/payment
  integration works in Framer. Credits ran out after the homepage.

## What ports into Vercel

Preferred elements only, original NED SPEND branding: sidebar +
hero, commitments strip, rich category tiles with subtitles,
dense cards with genuine compare-at/save only, premium product page,
dark admin Control Room, DoorDash-style cart drawer patterns.
Never copy Amazon/Temu/PITOR/DoorDash branding, assets or copy, and
never fake ratings, reviews, sales, scarcity or countdowns.
