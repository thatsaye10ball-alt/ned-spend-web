// SSR routes are invisible to @astrojs/sitemap (it only sees prerendered
// pages), so list their paths here. This runs synchronously in Astro's config
// chain (plain Node): no `astro:content`/`getCollection`, no `@/` alias. Read
// data from disk or a relative import instead. The starter ships no SSR
// content routes, so the list starts empty.
// NED SPEND: /search is SSR (reads ?q=); the bare route lists every product.
export function getSitemapPaths(): string[] {
  return ["/search"];
}
