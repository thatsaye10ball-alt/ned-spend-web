# NED SPEND — Design System

Figma-style design specification for the NED SPEND storefront. Written
2026-12-07. This is the **locked** design from the ChatGPT plan: blue
#247DE8, white, clean NEDSPEND wordmark (logo image removed 2026-12-11), clean professional
shopping interface, Amazon + Temu inspiration. It is a faithful spec of
that design — not a redesign. The live site implements this spec
(`app/globals.css`, `tailwind.config.ts`, `components/ui/`).

> The user did not like an earlier version of the UI and will supply his
> own reference images. When those arrive, this spec is the thing to
> change — see `DESIGN_HANDOFF.md`. Until then, this is the design.

## 1. Brand

| Item | Value |
| --- | --- |
| Brand name | NED SPEND |
| Tagline | Shop More. Spend Less. |
| Logo | Clean NEDSPEND wordmark only, **top left in the header** (footer reuses the wordmark). No logo image / mascot anywhere. Favicon is a simple white "N" on brand blue (`public/favicon.svg`). |
| Inspiration | Amazon (organized storefront, search, cart, checkout, accounts) + Temu (huge catalog, low prices, product discovery). Copy the layout language, never either brand's logo, name, or copy. |

## 2. Color tokens

| Token | Hex | Use |
| --- | --- | --- |
| `brand` | `#247DE8` | Primary buttons, links, search border, discount badges, active states |
| `brand.deep` | `#1769C2` | Blueprint primary blue; primary button hover |
| `brand.dark` | `#1459b8` | Hero deal-card gradient end, logo wordmark |
| `brand.pale` | `#F3F7FC` | Announcement bar, soft panels, collection tiles |
| `brand.soft` | `#edf4ff` | Active category / filter chips |
| `brand.line` | `#e7edf5` | Borders, dividers |
| `ink` | `#14243A` | Body text, headings |
| `ink.heading` | `#142a4c` | Display headings |
| `muted` | `#68758a` | Secondary text, captions |
| `muted.light` | `#8490a1` | Category labels, counts |
| White | `#FFFFFF` | Main background, cards |
| `amber.badge` | `#ffb52e` on `#132b50` | Cart count badge |
| `success.bg` / `success.text` | `#e7f6ec` / `#1d7a3a` | Available stock, "Save $X.XX" |
| `warning.bg` / `warning.text` | `#fff4e0` / `#9a5b00` | Low stock |
| `checking.bg` / `checking.text` | `#fff8e6` / `#7a5b12` | Availability checking (stale / error feed), with `#f5d98a` border |
| `danger.bg` / `danger.text` | `#fdecea` / `#b3261e` | Out of stock |
| Notice (amber) | `#fff8e6` bg, `#f5d98a` border, `#7a5b12` text | Seed / live catalog notes |

Product-art tone backgrounds (pastel, per product, from `product.tone`):

| Tone | Hex |
| --- | --- |
| lavender | `#f0edff` |
| mint | `#e9f8f2` |
| peach | `#fff0e8` |
| pink | `#fff0f5` |
| blue | `#eaf2ff` |
| sand | `#f7f0e7` |

Art areas also carry a soft radial white highlight (top centre) over the
tone colour.

## 3. Typography

| Role | Font | Size / weight / line-height |
| --- | --- | --- |
| Display (hero, page titles) | Manrope 800 | 52px desktop / 42px mobile, 1.08, tracking −2px |
| Section title | Manrope 800 | 28px desktop / 23px mobile, tracking −0.8px |
| Card title | DM Sans 700 | 13px, 1.4 |
| Body | DM Sans 400 | 13–14px, 1.5 |
| Small / caption | DM Sans 400 | 11px |
| Eyebrow (section label) | DM Sans 800 | 10px, uppercase, tracking 1.4px, brand colour |
| Price | DM Sans 800 | 18px (card), 28px (product detail) |
| Compare-at price | DM Sans 400, struck | 11px (card), 14px (detail), `#9ba5b2` |
| "Save $X.XX" | DM Sans 700 | 11px, `#1d7a3a` |

Body font stack: `'DM Sans', Arial, sans-serif`. Display stack:
`Manrope, 'DM Sans', Arial, sans-serif`. Loaded from Google Fonts in
`app/globals.css`.

## 4. Spacing, radii, shadows

- Page max width: **1240px**, centred. Side padding 32px desktop,
  20px tablet, 12–14px mobile.
- Section spacing: 48px between major homepage sections
  (`mb-12`); 24px between a section header and its grid.
- Card grid gap: 20px desktop, 10px mobile. Grids: 4 columns desktop,
  3 tablet (≤900px), 2 mobile (≤640px).
- Radii: cards **14px**, buttons **10px**, inputs **10px**, search
  bar **12px**, badges/pills **999px**, logo **13px**, hero **20px**.
- Shadows: card rest `0 1px 3px rgba(26,63,112,0.05)`; card hover
  `0 16px 34px rgba(26,63,112,0.10)` with −4px lift and
  `#c3d6f7` border; primary button `0 5px 14px rgba(36,125,232,0.17)`;
  hero `0 18px 45px rgba(23,63,112,0.08)`; deal card
  `0 24px 44px rgba(23,79,156,0.30)`.
- Focus: every interactive element gets a 2px `#247de8` outline,
  2px offset (`:focus-visible`).

## 5. Components

### Button (`components/ui/button.tsx`, shadcn-style)

| Variant | Look | Use |
| --- | --- | --- |
| default | Brand blue bg, white text, shadow | Add to cart, primary CTAs |
| outline | `#f4f8ff` bg, `#b6cdf2` border, brand text | Secondary actions, Out of stock (disabled) |
| ghost | Transparent, `#263d5c` text | Icon / quiet actions |
| link | Brand text, underline on hover | Text links |

Sizes: default h-11 px-5, sm h-9, lg h-12, icon 40×40. Radius 10px.
Hover: default darkens to `brand.deep`. Active: scale 0.98.
Disabled: 50% opacity, no pointer events.

### Badge (`components/ui/badge.tsx`)

Pill (999px), 11px bold, padding 6px 10px. Variants: `default`
(brand bg, white), `secondary` (soft bg, brand text), `outline`
(white bg, line border, brand text), `success`, `warning`,
`checking`, `destructive` (see §2).

### Stock badge (`components/ui/stock-badge.tsx`)

One mapping everywhere — a status always looks the same:

| Status | Badge | Label examples |
| --- | --- | --- |
| `available` | success (green) | Available |
| `low_stock` | warning (amber) | Low stock — only 8 left |
| `checking` | checking (amber, bordered) | Availability checking |
| `out_of_stock` | destructive (red) | Out of stock |

When status is `checking`, the reason is shown under the badge in
11px muted text (e.g. "One supplier feed for this product is stale
(last sync 3 days ago) — stock may have changed.").

### Input / Select

Height 40–44px, 10px radius, `#e7edf5` border, 14px padding.
Focus: brand ring. Search bar: 2px brand border, 12px radius,
brand search button on the right.

### Product card

- 14px radius, white, 1px `brand.line` border, rest shadow.
- Art area 200px (145px mobile), tone background + radial
  highlight, product emoji 80px centred with a soft drop shadow.
- Top-left: tag pill (white bg, brand text, e.g. "Best value").
  Top-right: discount pill (brand bg, white, e.g. "−10%").
  Top-right below discount: heart button (34px white circle,
  shadow, brand on hover) to save the product.
- Body (16px padding): category caption 10px muted → product name
  13px bold (links to detail) → blurb 11px muted → price row:
  price 18px extrabold ink, compare-at struck, "Save $X.XX" green
  → stock badge → delivery line 11px muted ("Delivery 2–4 days")
  → solid brand **Add to cart** button, full width → "View details →"
  link, 11px bold brand, centred.
- Out of stock: card 65% opacity, button replaced by disabled
  "Out of stock", product excluded from the shopping sections.

### Header (sticky)

Sticky top, white, 1px bottom border, subtle shadow. Left to right:
hamburger (mobile only) → logo top left (54px, 42px mobile) +
"NEDSPEND" wordmark (22px extrabold, "NED" `#0b4cb8`, "SPEND"
brand) → "Deliver to United States" (desktop) → search (flex-1,
brand border) → Orders → Saved → Account (sign-in) → Cart with
amber count badge (hidden until the cart loads, so it never pops
from 0). Mobile: search moves to its own full-width row.

### Navigation

48px bar under the header: All Categories (bold, menu icon),
Hot Offers, New Arrivals, Best Sellers, Help. Scrolls to the page
section on click. Horizontally scrollable on tablet, collapses
into the mobile menu on phones.

### Left sidebar

230px, sticky (top 104px under the sticky header), 14px radius,
white, 1px border, soft shadow. "Shop by category" heading,
category rows with emoji, name, and live product count; active
row is `brand.soft` bg with bold brand text. Below: a "Secure
shopping" note. Hidden ≤900px.

### Hero banner

20px radius, 1px `#dbe7fb` border, gradient `#f0f6ff → #f7faff →
#e8f1ff`, min-height 385px, two columns (copy left, art right).
Eyebrow "NED SPEND COLLECTION" (10px, tracking 1.4px, `#4771b3`),
headline "Discover More. *Spend Less.*" (52px Manrope 800,
" Spend Less." in brand), subcopy 14px muted, brand "Shop the
collection →" button, then "Secure shopping / Order tracking"
trust line. Art: two pale circles, a rotated brand-blue deal card
("FIND YOUR NEXT FAVORITE / Everyday discoveries / SHOP NED
SPEND"), and three floating white tiles (🎧 🛍️ 💡). Stacks on
mobile (art below copy, 510px min-height).

### Trust bar

Three items (Delivery updates / Shopping with confidence /
Here to help), 14px radius white card, 1px border, soft shadow,
brand icons.

### Section header

Eyebrow (10px brand, uppercase, tracking 1.4px) → title (28px
Manrope 800) → subtitle (13px muted) → right-aligned count
("4 deals", "6 products", 12px `#738198`).

### Footer

Top border, 4 columns: brand (logo 40px + "NED SPEND / Shop More.
Spend Less.") → Shop (category links) → Customer service
(Contact, Shipping, Returns, Help) → Policies (Privacy, Terms,
Returns & refunds, Seller center, Supplier dashboard, Inventory
admin). Bottom line: "© 2026 NED SPEND. All rights reserved."
10px `#8290a2`.

### Cart drawer

Right-side drawer, 440px max, white, full height, overlay
`rgba(16,33,61,0.40)`. Header "YOUR SHOPPING BAG / Cart (n)".
Items: 65px tone art tile, name, price (brand), quantity
stepper, Remove. Summary: subtotal, "Shipping, taxes and payment
options will be calculated at checkout.", solid brand
"Continue to checkout". Empty state: 🛍️, "Your cart is waiting",
"Continue shopping" button.

### Tables (admin / supplier / seller)

shadcn-style table with a horizontal-scroll wrapper so 7-column
tables never overflow a 390px phone. Header row 12px bold muted,
row dividers `brand.line`, status shown with the shared badges.

## 6. Screen-by-screen spec

### Homepage (`/`) — sections in this order

1. Announcement bar: "Welcome to NED SPEND • Shop More. Spend Less."
2. Header (see §5). 3. Navigation. 4. Sidebar + main column.
5. Hero banner. 6. Trust bar. 7. **Deals & Offers** — products
   with compare-at > selling price (discount ≥1%), sorted by
   discount, highest first; count shown. Empty state: "No deals
   right now."
8. **Popular Departments** — 8 Supabase categories with live
   product counts; "No products yet" when 0; links to category
   pages. 9. **New Arrivals** — labelled "Seed ordering — no
   arrival dates exist yet, so this lists the catalog in reverse
   order. Real recency needs an import date per product."
   10. **Best Sellers** — labelled "Seed ordering — no sales data
   exists yet, so this is sorted by available stock, highest first,
   not by sales. Real best-seller ranking needs order data."
   11. **Featured Collections** — Car & Travel, Pet Care, Home
   Storage tiles with counts. 12. **Shop grid ("Find something you
   love")** — full catalog with category filter pills and search;
   seed note when the catalog is seed data, live note when it is
   from Supabase. Out-of-stock items shown faded at the end.
   13. Newsletter band ("Deals, discoveries & more."). 14. Footer.
   Toast bottom-centre (`#17345d` bg, white text) for notices.

### Product page (`/product/[slug]`)

Announcement bar → compact header (logo only) → "← Back to all
products" → seed banner → two columns: art panel (340px, tone bg,
16px radius, tag, emoji 120px) and info (category caption, name
30px Manrope 800, blurb, price 28px + compare-at + green "You
save $X.XX (N% off)" pill, stock badge, checking note if any,
delivery line with truck icon, "Secure shopping" line, quantity
stepper + solid Add to cart, line total). Below: "What's in the
bundle" contents list, then any public-safe flags (e.g. liquid /
duty warnings) as amber notes. Footer.

### Category page (`/category/[slug]`)

Header/nav as homepage. Filter panel (14px radius card): search,
min/max price, sort (Featured / Price low→high / high→low /
Name A–Z), "In stock only" and "On deal only" checkboxes. Count
line, then the product grid using the shared product card.
Empty state: "No products match those filters."

### Cart drawer

See §5. Opens from the header cart button; cart persists in
localStorage (`ned-spend-cart`); quantities cap at 99 per line;
corrupt stored carts are dropped, not rendered.

### Checkout (`/checkout`)

Cart summary, shipping address form, smart-pricing totals
(subtotal, shipping, fees, total). **Payment step visibly
disabled** until Stripe is connected — no charge, no order
created, no supplier contacted. Shows "Prices from the live
catalog." when live.

### Customer account (`/account/orders`, `/orders/[id]`)

Order list and order detail with a status timeline (placed →
confirmed → shipped → delivered), tracking number when present,
and a return-request form. Honest empty states — no fake orders
or tracking numbers.

### Seller center (`/seller`)

Dashboard counts, my-products drafts, add-product form (name,
price, stock, category) with client validation; drafts save
locally as `pending_review` — sellers cannot publish their own
listings. Orders view shows "no orders yet" until there are
orders.

### Supplier dashboard (`/supplier`)

Registration form (saved as a local pending draft, nothing sent,
no credentials collected), connection status per supplier,
catalog-management view, sync badges (ok green, stale/error
amber). No costs, reliability, or margins on the page.

### Admin inventory (`/admin/inventory`)

Server-side admin-role gate: visitors see a sign-in prompt,
non-admins see "not authorized", protected content is not
rendered. Table of products with stock, fastest delivery, sync
state, and supplier-offer counts. Supplier costs are admin-only
and never reach client HTML.

## 7. Content rules (apply on every screen)

- **No fake ratings, review counts, or sales numbers.** "Best
  Sellers" and "New Arrivals" carry their seed-ordering labels
  until real order/arrival data exists.
- **No supplier costs, supplier names, reliability scores, or
  margins in any shopper-facing HTML.** Costs live server-side
  only (`lib/seed-supplier-offers.ts`, `server-only`).
- Stock is always shown with the shared badge + a plain-language
  reason when it is not a simple "Available".
- Prices are retail prices with a compare-at price only when the
  compare-at is genuinely above the selling price.
- Copy is plain and direct. Buttons say what they do ("Add to
  cart", "Continue to checkout"). "Coming soon" is only used for
  features that are genuinely not built yet (saved items, help
  centre, email sign-up), and each says so on the page.
- Mobile: sidebar hidden ≤900px, header wraps, nav collapses to
  the hamburger menu, grids go 4 → 3 → 2 columns, hero stacks,
  tables scroll sideways. No horizontal page overflow at 390px.

## 8. Tokens in code

- `tailwind.config.ts` — `brand` (DEFAULT `#247DE8`, `deep`,
  `dark`, `pale`, `soft`, `line`), `ink`, `muted`, fonts
  (`DM Sans`, `Manrope`), `max-w-store: 1240px`, shadows
  `card` / `primary`.
- `app/globals.css` — CSS variables (`--blue`, `--deep`, `--ink`,
  `--muted`, `--line`, `--pale`), base focus-visible ring, and the
  bespoke classes: `.product-card`, `.product-art`, `.product-tag`,
  `.product-discount`, `.heart`, `.deal-card`, `.hero-art`,
  `.cart-drawer`, `.overlay`, tone classes, `.timeline`.
- `components/ui/` — `button`, `badge`, `input`, `card`, `select`,
  `table`, `stock-badge`, `page-shell`.

## Retail rebuild (2026-12-11, ChatGPT template screenshots)

- Layout: white retail header (logo top-left, pill search, account/orders/cart), white nav row with blue "Browse Categories" button + Home/Shop/Deals/New Arrivals/Best Sellers/Track Order/Contact, left Browse Categories sidebar, hero "Discover more. Spend less." with real catalog product tiles right, honest trust strip, green NED SPEND Commitments strip, Lightning Deals (genuine discounts only, no countdowns/scarcity), Shop by Category tiles, dense product panels on light #F3F7FC background.
- Palette: primary #1769C2, navy #14243A, light #F3F7FC, white; deal price red #e62e04.
- Product tiles: original department illustrations (components/product-art.tsx) labelled "Supplier photo coming soon" until authorized supplier photos exist — no emoji art, no gradient icon blocks, no fake photos/ratings/sales.
- Cards: Temu density — full-bleed tile, red split price, genuine -% badge, save line, delivery/stock line, compact add-to-cart + save heart. Mobile deal rows show two cards with peek.
- Admin: sidebar nav (unbuilt sections disabled/"Soon"), icon stat cards, sales overview with honest flat empty chart, recent orders + system overview panels. Revenue never shown as profit.
