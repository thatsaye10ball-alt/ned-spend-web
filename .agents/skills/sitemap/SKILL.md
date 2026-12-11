---
name: sitemap
description: Configure sitemap generation, SSR sitemap paths, and the reverse-proxy sitemap mirror. Use when adding SSR routes, editing get-sitemap-paths.ts, robots.txt, or sourceSitemapUrl.
---

# Sitemap

Back to [AGENTS.md](../../../AGENTS.md).

`astro.config.mjs` is wired up with the `sitemapWithCustomPages` helper (`src/lib/sitemap/sitemap-with-custom-pages-plugin.ts`) — a thin wrapper around `@astrojs/sitemap` that emits `sitemap-index.xml` at build. `src/pages/robots.txt.ts` points crawlers at it. Anything prerendered is auto-included; SSR routes aren't, so their paths are enumerated in `get-sitemap-paths.ts` (below).

**Ploy patches the `site:` literal** in `astro.config.mjs` to the tenant's domain at deploy time. Don't replace it with an env-var lookup — the AST patcher needs a string literal, and it only rewrites that one literal (so `${site}/...` elsewhere in the config never gets patched). The helper works around this with a placeholder host that gets rewritten at sitemap-emit time.

## SSR dynamic routes

Dynamic, collection-backed routes are an exception to [prerender-by-default](../routing/SKILL.md): render them on demand (SSR), not prerendered via `getStaticPaths` — that keeps build/deploy time flat as content grows (see [Content collections](../content/SKILL.md#content-collections)). SSR routes are invisible to `@astrojs/sitemap`, so enumerate their paths in `src/lib/sitemap/get-sitemap-paths.ts`.

It returns an empty list in the starter. Add sources (helper, API client, hardcoded array) using relative imports:

```ts
// src/lib/sitemap/get-sitemap-paths.ts
import { getAllProducts } from "../../products"; // or wherever your data lives

export function getSitemapPaths(): string[] {
  return getAllProducts().map((p) => `/products/${p.slug}`);
}
```

`getSitemapPaths()` runs **synchronously in Astro's config chain** (plain Node) — so `astro:content`/`getCollection` and the `@/` alias aren't available there. Read collection files from disk (`node:fs`) rather than calling `getCollection`, and match the slug the route resolves (the glob loader slugs each path segment and honors a `slug` frontmatter override). The plugin reads `getSitemapPaths()` at config time and accepts a `SitemapOptions` argument (`filter`, `i18n`, custom `serialize`, etc.). It's spread into `integrations` because it returns two integrations (a capture-site hook plus the configured `sitemap()`).

## Sitemap proxy (reverse-proxy tenants)

For tenants reverse-proxying an existing site at a different origin, set `SITE_CONFIG.sourceSitemapUrl` to that origin's sitemap URL. `/sitemap.xml` then mirrors it with every URL's host rewritten to the live Ploy domain. It's **request-time (SSR)** with a ~1h edge cache (Cloudflare `cf.cacheTtl`), so upstream page edits propagate without redeploying. A `<sitemapindex>` source is mirrored structurally via the `/proxied-sitemap-[i].xml` route (one entry per upstream entry); pass an array of URLs instead if the upstream has no single root sitemap. Nested indexes are intentionally unsupported (the entry route fails safe to an empty sitemap), as is a non-XML upstream response.

`sitemapWithCustomPages` injects both routes only when `sourceSitemapUrl` is set, and `robots.txt` advertises `/sitemap.xml` alongside the build-time `sitemap-index.xml` (which still covers the tenant's own prerendered pages). Leave `sourceSitemapUrl` empty to disable. The runtime is split across `src/lib/sitemap/sitemap.ts` (the `/sitemap.xml` route), `src/lib/sitemap/proxy-sitemap.ts` (the per-entry `/proxied-sitemap-[i].xml` route), and `src/lib/sitemap/shared.ts` (fetch / parse / rewrite helpers).
