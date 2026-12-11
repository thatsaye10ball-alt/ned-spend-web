import type { APIRoute } from "astro";

import {
  resolveSiteDescription,
  resolveSiteName,
} from "@/lib/seo/site-identity";
import { SITE_CONFIG } from "@/site-config";

export const prerender = true;

// Generates /llms.txt at dev/build time with no crawler or AI step.
// Today it lists a few manually curated core and discovery links. Later, this
// can grow to include maintained nav/footer links, product/service pages,
// content entries, or other route metadata.

export const GET: APIRoute = ({ site }) => {
  const origin = site?.origin ?? "https://example.com";
  const siteName = resolveSiteName(SITE_CONFIG.name);
  const siteDescription = resolveSiteDescription(SITE_CONFIG.description);
  const lines = [
    ...(siteName ? [`# ${siteName}`, ""] : []),
    ...(siteDescription ? [`> ${siteDescription}`, ""] : []),
    "This file is generated from the site's source content. It is a curated index for AI assistants, not a crawler permissions file. For crawler permissions, see `/robots.txt`.",
    "",
    "## Core Pages",
    "",
    `- [Home](${new URL("/", origin).href}): Primary overview of the site.`,
    "",
    "## Discovery",
    "",
    `- [Sitemap](${new URL("/sitemap-index.xml", origin).href}): Complete search-engine sitemap, if available.`,
    `- [Robots policy](${new URL("/robots.txt", origin).href}): Crawler permissions for automated agents.`,
    "",
  ];

  return new Response(lines.join("\n"), {
    headers: {
      "content-type": "text/plain; charset=utf-8",
    },
  });
};
