---
name: frontend
description: Build frontend UI — where components, sections, SVGs, and helpers live, when to promote them, how to write them (props with defaults, CVA, shadcn adaptation), and how to style them with ploy-* design tokens. Use when creating, editing, styling, or moving code in src/components, src/lib, or globals.css.
---

# Frontend

Back to [AGENTS.md](../../../AGENTS.md).

## File organization

```
src/pages/              # Astro routes (thin shells)
src/components/
  pages/
    home/               # everything local to the home route
      page.tsx          # page composition (entry point)
      sections/         # page-only sections
      components/       # page-only sub-components
      svgs/             # page-only SVGs
  sections/             # shared sections (navbar, footer)
  ui/                   # shared primitives (custom, or shadcn when added)
  svgs/                 # shared SVGs
src/lib/                # framework-agnostic helpers, hooks, utils
src/styles/globals.css  # Tailwind v4 config + theme tokens
src/layouts/Layout.astro # HTML shell
```

Directories in this tree that don't exist yet (`sections/`, `svgs/`, a page's
`components/`) are promotion targets — create them when the promotion ladder
below says to, not preemptively.

### Promotion ladder

Keep things local until a second consumer needs them.

| Thing     | Starts in                  | Promote to             | When                       |
| --------- | -------------------------- | ---------------------- | -------------------------- |
| Component | `pages/<page>/components/` | `components/ui/`       | A second page needs it     |
| Section   | `pages/<page>/sections/`   | `components/sections/` | A second page needs it     |
| SVG       | `pages/<page>/svgs/`       | `components/svgs/`     | Used by shared ui/sections |
| Helper    | inline in file             | `src/lib/`             | A second file needs it     |

Never import from `pages/<page>/` into shared code. If shared code needs it, promote first.

## Component patterns

### Props and defaults

Section and page components that render copy or repeated children should be drop-in editable:

```tsx
interface Props {
  heading?: string;
  description?: string;
  features?: Feature[];
}

const DEFAULT_FEATURES: Feature[] = [
  /* ... */
];

export function FeaturesSection({
  heading = "Why choose us",
  description = "...",
  features = DEFAULT_FEATURES,
}: Props) {
  /* ... */
}
```

- Plain text: `string` prop with default.
- Rich copy with markup: `ReactNode` prop.
- Repeated items: array prop with typed shape + `DEFAULT_*` constant.
- Props that represent data (IDs, user input, API responses) should be required — don't fabricate defaults for those.

### Variants with CVA

When a prop maps to className combinations, use `class-variance-authority`. Shared classes go in the base string — variants hold only what differs.

```tsx
const buttonVariants = cva(
  "inline-flex items-center rounded-button font-button",
  {
    variants: {
      variant: {
        primary:
          "bg-ploy-button-primary-background text-ploy-button-primary-text",
        secondary:
          "bg-ploy-button-secondary-background text-ploy-button-secondary-text",
      },
    },
    defaultVariants: { variant: "primary" },
  },
);
```

### Base components

Check `src/components/ui/` first — the component may already exist. If not, **prefer building a brand-adapted base component** that follows shadcn/ui conventions (composition, `cn()` + CVA variants, `forwardRef`, named exports) and uses the ploy token system for styling.

Reach for shadcn/ui itself when it's a better fit — complex primitives (dialogs, popovers, comboboxes) where reimplementing accessibility and interaction would be wasteful. Install it, then adapt it to the brand tokens:

```bash
bunx shadcn@latest add <component>
```

### Extracted sub-components

Repeated JSX inside a single file becomes a local function component in that file. Promote only when a second file needs it.

## Styling

All colors use `ploy-*` token classes from `globals.css` — never raw `var()` or hex. Pick the highest tier that carries your intent: semantic alias → surface slot (S0–S5) → base neutral/accent → color scale (50–950).

Full hierarchy, surface slots, and token groups: [references/styling.md](./references/styling.md).
