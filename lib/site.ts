// NED SPEND — site-wide SEO helpers (server-safe, pure data).
//
// One place for the canonical URL and the metadata every page shares,
// so a page never invents a different domain, title format, or image.
// The canonical site is the Vercel production deployment:
// https://ned-spend-web.vercel.app
//
// Open Graph images use the teddy-bear logo (public/ned-spend-logo.png)
// — the brand mark — because there are no real product photographs yet
// and no fake product photos are ever generated for listings.

import type { Metadata } from "next";

export const SITE_URL = "https://ned-spend-web.vercel.app";
export const SITE_NAME = "NED SPEND";
export const SITE_TAGLINE = "Shop More. Spend Less.";
export const SITE_DESCRIPTION =
  "NED SPEND — everyday essentials from trusted suppliers, shipped direct to you. Discover more, spend less.";
export const SITE_OG_IMAGE = "/ned-spend-logo.png";

export interface SiteMetadataInput {
  /** Page title without the site name (the template appends it). */
  title: string | { absolute: string };
  description: string;
  /** Path from the site root, e.g. "/category/car-accessories". */
  path: string;
  /** Open Graph image path. Defaults to the logo. */
  ogImage?: string;
  /** Gated/private pages: keep out of search indexes. */
  noindex?: boolean;
}

/**
 * Build a page's metadata: title template, description, canonical URL,
 * Open Graph tags and a Twitter card — all pointing at the canonical
 * site, never at a preview deployment.
 */
export function siteMetadata(input: SiteMetadataInput): Metadata {
  const url = `${SITE_URL}${input.path}`;
  const image = input.ogImage ?? SITE_OG_IMAGE;
  return {
    title: input.title,
    description: input.description,
    alternates: { canonical: url },
    ...(input.noindex ? { robots: { index: false, follow: false } } : {}),
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title: typeof input.title === "string" ? `${input.title} | ${SITE_NAME}` : input.title.absolute,
      description: input.description,
      url,
      images: [{ url: image, alt: `${SITE_NAME} — ${SITE_TAGLINE}` }],
    },
    twitter: {
      card: "summary_large_image",
      title: typeof input.title === "string" ? `${input.title} | ${SITE_NAME}` : input.title.absolute,
      description: input.description,
      images: [image],
    },
  };
}

/** Absolute canonical URL for a site path (used by the sitemap). */
export function siteUrl(path: string): string {
  return `${SITE_URL}${path}`;
}
