---
name: routing
description: Add pages and choose prerender vs SSR. Use when creating a route, editing src/pages, or deciding whether a page is static or on demand.
---

# Routing

Back to [AGENTS.md](../../../AGENTS.md).

Astro uses file-based routing. `.astro` files are thin shells that mount React components — all visual work lives in `.tsx` files.

**To add a new page** (e.g., `/pricing`):

1. Create the React page at `src/components/pages/pricing/page.tsx`:

```tsx
export function PricingPage() {
  return <div>Pricing</div>;
}
```

2. Create the Astro route at `src/pages/pricing.astro`:

```astro
---
import Layout from "../layouts/Layout.astro";
import { PricingPage } from "@/components/pages/pricing/page";

export const prerender = true;
---

<Layout title="Pricing">
  <PricingPage client:load />
</Layout>
```

`export const prerender = true` builds the page to a static file (fast, edge-cached loads) and auto-includes it in the sitemap.

**Prerender by default.** Add it to every page unless the route is one of these — `output: "server"` makes SSR the framework default, so this is a per-page opt-in; don't forget the export. Keep these SSR (just omit `prerender`); prerendering them would bloat build/deploy time or serve stale data:

- **Dynamic / collection-backed** — paths grow with content (see [Content collections](../content/SKILL.md#content-collections)); prerendering emits one HTML file per page per deploy, SSR keeps build time flat.
- **External-API-backed** — fetches from an API / CMS / DB whose data must stay fresh without a redeploy.
- **Request-time** — needs per-request data (auth-gated, personalized, headers/cookies).
