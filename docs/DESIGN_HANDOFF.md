# NED SPEND — Design handoff

One-page note for the user (or a designer). Written 2026-12-07.

## What the design is

NED SPEND is a blue-and-white shopping marketplace, Amazon + Temu
inspiration, with a teddy-bear mascot in the logo only. The full spec
is in [`DESIGN_SYSTEM.md`](DESIGN_SYSTEM.md) and the visual reference
is [`design/homepage-mockup.html`](design/homepage-mockup.html) — open
that file in a browser to see the homepage at desktop width (1240px)
and at mobile width (375px). The live site at
https://ned-spend-web.vercel.app/ already implements this design.

- **Brand:** blue `#247DE8`, white `#FFFFFF`, tagline "Shop More.
  Spend Less.", logo `public/ned-spend-logo.png` top left only.
- **Homepage, in order:** announcement bar → header (logo, search,
  Orders, Saved, Account, cart) → navigation (All Categories, Hot
  Offers, New Arrivals, Best Sellers, Help) → left category sidebar
  → hero banner ("NED SPEND COLLECTION — Discover More. Spend
  Less.") → trust bar → Deals & Offers → Popular Departments →
  New Arrivals → Best Sellers → Featured Collections → shop grid →
  newsletter band → footer.
- **Product cards:** pastel tone art, tag + discount pills, price +
  compare-at + green "Save $X.XX", shared stock badge, solid blue
  Add to cart.
- **Rules that stay:** no fake ratings, reviews, or sales numbers
  (Best Sellers / New Arrivals carry their seed-ordering labels
  until real data exists); no supplier costs in shopper-facing
  pages; stock always shows a plain-language reason when it is not
  simply "Available".

## What is still the user's call

1. **Your own reference images.** You uploaded two images to
   ChatGPT as the design you want ("We should look exactly like
   this"). They cannot be seen from the ChatGPT share link — it
   only shows "Uploaded an image" placeholders. Upload those two
   images here and the design gets rebuilt to match them exactly;
   this spec is what changes, not the code underneath.
2. **Figma.** There is no Figma design file anywhere — the
   ChatGPT conversation only links the Figma homepage. No Figma
   account or file was created, and none can be created without
   you signing in. If you want a real Figma file, that needs your
   Figma account.
3. **Stripe, domain, real suppliers.** Checkout payment stays
   disabled until Stripe is connected; no domain bought; no live
   supplier feed yet. Those are business steps, not design steps.

## How to turn this spec into a Figma file

1. In Figma, create a new file called **NED SPEND**.
2. Add the tokens as styles: Colors — Brand `#247DE8`, Brand Deep
   `#1a5fb8`, Brand Dark `#1459b8`, Brand Pale `#f3f7ff`, Brand
   Soft `#edf4ff`, Line `#e7edf5`, Ink `#17243a`, Heading
   `#142a4c`, Muted `#68758a`, Success `#1d7a3a` on `#e7f6ec`,
   Warning `#9a5b00` on `#fff4e0`, Checking `#7a5b12` on
   `#fff8e6`, Danger `#b3261e` on `#fdecea`. Text styles — Display
   (Manrope 800, 52px, −2px), Section Title (Manrope 800, 28px,
   −0.8px), Card Title (DM Sans 700, 13px), Body (DM Sans 400,
   13px), Eyebrow (DM Sans 800, 10px, uppercase, 1.4px tracking),
   Price (DM Sans 800, 18px).
3. Build components first: Button (default / outline / ghost /
   link), Badge (default / secondary / outline / success /
   warning / checking / destructive), Input, Product Card,
   Stock Badge, Header, Navigation, Sidebar, Hero, Footer,
   Cart Drawer. Each with default, hover, focus, and disabled
   states per `DESIGN_SYSTEM.md` §5.
4. Build the frames per `DESIGN_SYSTEM.md` §6, in this order:
   Homepage (1240px desktop + 375px mobile), Product page,
   Category page, Cart drawer, Checkout, Account / Orders,
   Seller center, Supplier dashboard, Admin inventory.
5. Use the mockup (`design/homepage-mockup.html`) as the visual
   reference for the homepage frame, and the live site
   (https://ned-spend-web.vercel.app/) to check spacing and
   behaviour. Real product photos replace the emoji art tiles
   when a supplier feed supplies images.
