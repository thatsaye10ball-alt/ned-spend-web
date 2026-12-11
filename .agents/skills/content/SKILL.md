---
name: content
description: Add Markdown/MDX content with Astro content collections (schemas, references, drafts, SSR collection routes). Use when adding src/content, content.config.ts, live.config.ts, or collection-backed routes.
---

# Content

Back to [AGENTS.md](../../../AGENTS.md).

## Content collections

The starter ships no content collection and no `src/content.config.ts`. Pages are `.astro` routes that mount React (see [routing](../routing/SKILL.md)). Add a collection only when the site needs repeated Markdown/MDX entries (a blog, case studies, legal pages).

To add one (a blog as the example):

1. Create `src/content.config.ts`:

   ```ts
   import { defineCollection } from "astro:content";
   import { z } from "astro/zod";
   import { glob } from "astro/loaders";

   const posts = defineCollection({
     loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/posts" }),
     schema: z.object({
       title: z.string(),
       pubDate: z.coerce.date(),
       description: z.string().optional(),
       draft: z.boolean().default(false),
     }),
   });

   export const collections = { posts };
   ```

2. Add Markdown files in `src/content/posts/` with matching frontmatter. `draft: true` entries should render in dev only.
3. Add an SSR route, e.g. `src/pages/blog/[...slug].astro` (pattern below).
4. List the route's paths in `src/lib/sitemap/get-sitemap-paths.ts` (see [sitemap](../sitemap/SKILL.md)).

Define collections with Astro content loaders and zod schemas. Use `glob()` loaders for file-backed Markdown/MDX collections, and keep each collection's schema strict enough to catch bad frontmatter early.

Use `z.coerce.date()` for frontmatter dates. Markdown frontmatter starts as serialized data, so `z.date()` is usually too strict for author-edited files.

Use schema defaults for optional publishing fields and repeatable references:

```ts
import { reference } from "astro:content";

// inside the schema:
draft: z.boolean().default(false),
tags: z.array(reference("tags")).default([]),
```

References are validated by entry ID. If a post references:

```yaml
tags:
  - astro
category: guides
```

then `src/content/tags/astro.md` and `src/content/categories/guides.md` must exist. Rename referenced files carefully because the filename/path is the reference ID.

Nested content IDs include their folder path. A file at `src/content/posts/2026/example.md` is referenced as `2026/example`, not just `example`.

Draft filtering is the route/helper's responsibility. Use a shared helper for collection listings so draft behavior stays consistent:

```ts
const isPublished = <T extends { data: { draft?: boolean } }>(entry: T) =>
  !entry.data.draft || !import.meta.env.PROD;
```

**Collection-backed routes are the main exception to [prerender-by-default](../routing/SKILL.md) — keep them SSR (on demand).** A catch-all or content route should read `Astro.params`, fetch the entry at request time with `getEntry()` (or `getCollection()` + filter), and return a 404 `Response` on a miss:

```astro
---
import { getEntry, render } from "astro:content";
import Layout from "../../layouts/Layout.astro";

const { slug } = Astro.params;
const entry = slug ? await getEntry("posts", slug) : undefined;
if (!entry || (import.meta.env.PROD && entry.data.draft)) {
  return new Response(null, { status: 404 });
}
const { Content } = await render(entry);
---

<Layout
  title={entry.data.title}
  description={entry.data.description}
  type="article"
>
  <article class="prose mx-auto max-w-3xl px-4 py-12"><Content /></article>
</Layout>
```

Since `output: "server"` is SSR by default, you keep these on demand simply by _not_ adding `export const prerender = true`. Prerendering builds and uploads one HTML file per entry on every deploy. On-demand routes skip that work. SSR routes don't auto-register in the sitemap, so their slugs go in `src/lib/sitemap/get-sitemap-paths.ts`.

Reserve `getStaticPaths()` + `export const prerender = true` for routes with a small, fixed set of paths worth pre-building to static HTML. Note `getStaticPaths()`/`paginate()` require `prerender = true`; if you keep a route on demand, don't depend on `Astro.props` from `getStaticPaths()` — read `Astro.params` and compute the result at request time.

For external CMS/API/DB content that must update without a redeploy, use a live content collection (`src/live.config.ts`, stable in Astro 6) instead of a build-time collection. Its routes won't appear in the build-time sitemap — `get-sitemap-paths.ts` can't enumerate them — so if you need them indexed, add an on-demand `*.xml.ts` endpoint that fetches the slugs at request time.

Render Markdown/MDX content inside a `.prose` container when article typography should apply. Wrap custom MDX UI in `not-prose` when it should keep its own component styling instead of inheriting Tailwind Typography article styles.

Keep MDX content lightweight. Avoid importing client-heavy React components into content unless the content explicitly needs that behavior.

For simple site search, searching title, description/summary, and body is acceptable. For production-grade search, prefer a normalized or indexed search layer rather than expanding ad hoc string matching in route files.
