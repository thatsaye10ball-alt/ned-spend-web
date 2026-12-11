// NED SPEND — sitemap.
//
// Lists every public page a search engine should find: the homepage,
// all 9 storefront departments and the 6 seed products.
// The live catalog holds the same 6 product slugs, so the seed list is
// the right source here — no supplier costs, no fake pages, no
// admin/seller/supplier or account pages (those are gated, not public).

import type { MetadataRoute } from "next";
import { CATEGORIES } from "../lib/catalog";
import { SEED_PRODUCTS } from "../lib/seed-products";
import { siteUrl } from "../lib/site";
import { POLICIES } from "../lib/policies";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: siteUrl("/"), lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: siteUrl("/categories"), lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    ...CATEGORIES.map((c) => ({
      url: siteUrl(`/category/${c.slug}`),
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    { url: siteUrl("/help"), lastModified: now, changeFrequency: "monthly" as const, priority: 0.5 },
    ...POLICIES.map((p) => ({ url: siteUrl(`/policies/${p.slug}`), lastModified: now, changeFrequency: "monthly" as const, priority: 0.4 })),
    ...SEED_PRODUCTS.map((p) => ({
      url: siteUrl(`/product/${p.slug}`),
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}
