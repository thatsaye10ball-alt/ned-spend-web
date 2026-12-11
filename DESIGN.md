# NED SPEND — Design

## Feeling
A premium, full-scale American online shopping marketplace, inspired by Amazon and Temu: a professionally designed, billion-dollar ecommerce retailer, not a generic AI website template.

## Brand identity
- The wordmark reads **NED SPEND**; the lockup pairs it with the blue teddy-bear mark on a white tile. “SPEND” is blue; the optional tagline is “Shop more. Spend less.”
- Headings use Bricolage Grotesque Variable; body text, eyebrows and buttons use Figtree Variable. System sans-serif is the fallback.

## Color palette
The theme comment names the design-upload palette; CSS implements its semantic colors as OKLCH tokens.
- **Brand blue — `#1769C2`** (`--ploy-accent-primary: oklch(0.524 0.158 254.8)`): hero field, primary buttons, links, focus rings, active states and blue-tinted highlights.
- **Navy — `#14243A`** (`--ploy-neutral-inverse: oklch(0.258 0.047 256.6)`): announcement bar, footer and other inverse/dark panels; also the primary text color on light surfaces.
- **Pale blue — `#F3F7FC`** (`--ploy-neutral-secondary: oklch(0.975 0.008 253.9)`): soft secondary surfaces, including cards and panels.
- **Deal red — `#E62E04`** (`--ploy-accent-secondary: oklch(0.599 0.222 32.5)`): deal prices, discount badges and deal actions/panels.
- **Savings green — `#12805C`** (`--ploy-accent-tertiary: oklch(0.533 0.108 164.3)`): savings callouts and success messages.
- **White — `#FFFFFF`** (`--ploy-neutral-primary: oklch(1 0 0)`): page canvas, raised/card surfaces, form fields and the logo tile.
- Secondary body text uses `oklch(0.522 0.037 254.2)`; inverse secondary text uses `oklch(0.86 0.04 254)`; primary borders use `oklch(0.905 0.02 250.4)`.

## Type scale
- Headings: Bricolage Grotesque Variable, weight 750 (800 for bold), letter spacing `-0.03em`, line height `1.05`.
- Body: Figtree Variable, weight 450 (650 bold), line height `1.5`. Buttons use Figtree Variable at weight 700.
- Theme sizes: `9xl 8rem`, `8xl 6rem`, `7xl 4.75rem`, `6xl 3.875rem`, `5xl 3rem`, `4xl 2.25rem`, `3xl 1.75rem`, `2xl 1.375rem`, `xl 1.1875rem`, `lg 1.0625rem`, `base 0.9375rem`, `sm 0.8125rem`, `xs 0.71875rem`.

## Shapes and components
- Base radius is `1rem`; cards are `1.25rem`; buttons and inputs are pill-shaped (`999px`). The current interface has soft rounded cards, pill controls and restrained borders.
- Primary buttons are blue; secondary buttons are white with a pale border; dark/navy and white variants support inverse/photo contexts. Deal-red buttons appear in promotions.
- Product tiles use square product imagery, rounded media, compact seller/name/price details, a Demo label, and save/add controls. Responsive product grids range from two to five columns, alongside horizontal product rails.

## Layout
- Page content sits in a centered container up to `1440px`, with horizontal padding `16px` on small screens, `24px` at medium widths and `32px` at large widths.
- The store header has an announcement bar, sticky main row with logo/search/account/saved/cart, and a department navigation row with desktop mega-menu. On mobile, it has a menu drawer, full-width search, horizontal department navigation and a fixed four-item bottom tab bar.
- Catalog filters and sort controls sit beside product grids on desktop and open in a filter sheet on mobile. Product shelves and department tiles are clearly separated.
- The homepage has a wide, rounded promotional hero with three overlapping collection tiles, followed by compact shopping sections. The footer pairs a blue newsletter panel with a navy link area.

## Imagery
- Current imagery combines studio-style product packshots with editorial collection scenes. The generated hero is a multi-department still life on pale-blue plinths, with open blue space for copy; collection tiles use home, pet and car scenes. Product and seller imagery in this prototype is illustrative/demo imagery, not supplier photography.
- Product images appear in rounded media frames with restrained hover zoom; the current photo treatment is clean and product-focused.

## Motion
- The hero image has a slow 2.4-second entrance zoom; the headline, supporting line and CTAs fade/raise in over 0.9 seconds. Product images use a gentle hover scale; product detail images support pointer-based zoom. The global `prefers-reduced-motion` query minimizes animation, transition and smooth-scroll motion.
