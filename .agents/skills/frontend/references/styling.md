# Styling with ploy tokens

Back to [frontend](../SKILL.md).

All colors use the `ploy-*` token system defined in `globals.css`. Grep `@theme` in `globals.css` to see available tokens. Always use token classes (`bg-ploy-accent-primary`), never raw `var()` refs or hex values. If a shade doesn't exist, add it to `@theme`.

## Reach-for hierarchy

Pick the highest tier that expresses your intent. Drop a tier only when the one above can't carry the meaning.

1. **Semantic aliases** — `bg-ploy-background-primary`, `text-ploy-text-primary`, `border-ploy-border-primary`, `ploy-button-primary-*`. Default choice. Binds to role and swaps correctly across themes.
2. **Surface slots (S0–S5)** — `bg-ploy-neutral-primary-s0` … `-s5`. For layered surfaces that must stay visually distinct as they stack (nested cards, popovers, hovered rows).
3. **Base neutrals / accents** — `bg-ploy-neutral-primary`, `bg-ploy-accent-primary`. For brand/CTA moments where you want the exact root color, not a surface layer.
4. **Color scales (50–950)** — `bg-ploy-accent-primary-500`, `bg-ploy-neutral-primary-100`. For specific shades, gradients, or when opacity doesn't give enough contrast.

**Hover states:** Prefer opacity first (`hover:bg-ploy-accent-primary/90`). Fall back to scales when opacity reveals content underneath.

## Surface slots

| Slot | Role              | Typical use                                   |
| ---- | ----------------- | --------------------------------------------- |
| `s0` | Highlight         | Sticky top bar, lifted element above the page |
| `s1` | Base surface      | Page background (= `ploy-neutral-primary`)    |
| `s2` | Alternate surface | Cards, alternating sections                   |
| `s3` | Elevated surface  | Popovers, nested cards, menus                 |
| `s4` | Stronger contrast | Input wells, inset regions                    |
| `s5` | Deepest contrast  | Borders, dividers, input outlines             |

## Token groups

| Group       | Examples                                                             | Use for                    |
| ----------- | -------------------------------------------------------------------- | -------------------------- |
| Backgrounds | `bg-ploy-background-primary`, `-secondary`, `-inverse`               | Page/section backgrounds   |
| Text        | `text-ploy-text-primary`, `-secondary`, `-inverse`                   | Body copy                  |
| Accents     | `bg-ploy-accent-primary`, `-secondary`, `-tertiary`                  | Brand/CTA colors           |
| Surfaces    | `bg-ploy-neutral-primary-s0` … `-s5`                                 | Layered surfaces (depth)   |
| Buttons     | `bg-ploy-button-primary-background`, `text-ploy-button-primary-text` | Button styling             |
| Borders     | `border-ploy-border-primary`                                         | Dividers, outlines         |
| Neutrals    | `bg-ploy-neutral-primary`, `-secondary`, `-inverse`                  | Surface colors             |
| Scales      | `bg-ploy-accent-primary-500`, `bg-ploy-neutral-primary-100`          | Specific shades, gradients |
