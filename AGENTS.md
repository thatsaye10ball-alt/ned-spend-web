# AGENTS.md

## Gate

`npm run verify` (eslint + typecheck + build) is the gate. Run it after every
change. If it fails, your change is broken. Other scripts:
[`commands`](./.agents/skills/commands/SKILL.md).

## Stack

| Layer      | Tool                              |
| ---------- | --------------------------------- |
| Framework  | Astro 6 (SSR, file-based routing) |
| UI         | React 19                          |
| Types      | TypeScript (strict)               |
| Styling    | Tailwind CSS v4                   |
| Components | CVA (+ shadcn/ui when needed)     |
| Animations | motion/react                      |
| Icons      | lucide-react                      |
| Forms      | react-hook-form + zod             |
| Deploy     | Cloudflare Workers                |

**Tailwind v4:** Config lives in `src/styles/globals.css`, not a config file.

**Path alias:** `@/*` maps to `./src/*`.

## Principles

1. **Keep things local until a second consumer needs them.** Page-only code
   lives under `src/components/pages/<page>/`. Promote to shared dirs only on
   second use. Never import from `pages/<page>/` into shared code.
2. **`.astro` files are thin shells.** All visual work lives in `.tsx`.
3. **Prerender by default.** Add `export const prerender = true` to every page,
   except dynamic/collection-backed, external-API-backed, or request-time
   routes — keep those SSR so build time stays flat and data stays fresh.
4. **SSR routes need manual sitemap entries** in
   `src/lib/sitemap/get-sitemap-paths.ts`.
5. **Colors use `ploy-*` token classes only.** Never raw `var()` or hex. Pick
   the highest tier that carries your intent: semantic alias → surface slot →
   base neutral/accent → color scale.
6. **Sections and pages are drop-in editable:** copy as props with defaults,
   repeated items as typed arrays with a `DEFAULT_*` constant. Data props stay
   required.
7. **Reuse before you build.** Check `src/components/ui/` first; build
   brand-adapted shadcn-style primitives; reach for shadcn/ui itself when it's
   a better fit (complex primitives like dialogs, popovers, comboboxes).
8. **Git is shared durable history.** Move forward only — no force-push, reset,
   or rebase without explicit recovery intent.

## Conventions

- **Files:** kebab-case (`hero-section.tsx`). **Exports:** PascalCase (`HeroSection`).
- **Imports within a page subtree** — relative: `../components/hero-card`, `./sections/hero`.
- **Imports into shared code** — use `@/`: `@/components/seo`, `@/lib/utils`.
- **Responsive styling:** use Tailwind breakpoints (`md:`, `lg:`), not `useEffect` + `matchMedia`.
- **Icons:** use `lucide-react`, not emoji.
- **Animations:** import from `motion/react`; always set `initial`.

## Do not change

- `scripts` and `name` (`ploy-web`) in `package.json`.
- The `site:` string literal in `astro.config.mjs` (Ploy patches it at deploy).
- Lockfiles: if deps change, regenerate both `package-lock.json` and `bun.lock`.
- Committing your own `wrangler.toml|jsonc` changes for non-Ploy deploys is
  discouraged; it conflicts with Ploy's publishing.

## Skills

| Skill                                                          | Load when                                                    |
| -------------------------------------------------------------- | ------------------------------------------------------------ |
| [`commands`](./.agents/skills/commands/SKILL.md)               | Running scripts, changing the verify runner                  |
| [`frontend`](./.agents/skills/frontend/SKILL.md)               | File placement, promotion ladder, components, ploy-\* tokens |
| [`routing`](./.agents/skills/routing/SKILL.md)                 | Adding a page, prerender vs SSR                              |
| [`sitemap`](./.agents/skills/sitemap/SKILL.md)                 | SSR route paths, sitemap proxy                               |
| [`animations`](./.agents/skills/animations/SKILL.md)           | Tailwind vs motion, FOUC, reduced motion                     |
| [`forms`](./.agents/skills/forms/SKILL.md)                     | PloyForm, `submitForm`                                       |
| [`analytics`](./.agents/skills/analytics/SKILL.md)             | Custom tracking events                                       |
| [`content`](./.agents/skills/content/SKILL.md)                 | Adding Markdown/MDX content collections                      |
| [`git`](./.agents/skills/git/SKILL.md)                         | Commits, pushes, rollback, deploying outside Ploy            |
| [`troubleshooting`](./.agents/skills/troubleshooting/SKILL.md) | Build/dev errors, stale sandbox                              |

<!-- ploy:design-references -->
## Design references

Before you build a new page, read [DESIGN.md](./DESIGN.md).
Before you write or change copy, read [COPYWRITING.md](./COPYWRITING.md).
Keep the homepage hero for the homepage.
<!-- /ploy:design-references -->
