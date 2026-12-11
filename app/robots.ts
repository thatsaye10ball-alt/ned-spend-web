// NED SPEND — robots.
//
// Everything public is crawlable; the sitemap is the single source of
// public URLs. Gated areas (admin, seller, supplier, account, orders)
// are not listed in the sitemap and are not crawlable content —
// disallowing them here keeps search engines out of sign-in-gated
// pages. No crawler is blocked from the storefront itself.

import type { MetadataRoute } from "next";
import { siteUrl } from "../lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin/", "/seller", "/supplier", "/account/", "/orders/", "/checkout", "/auth/", "/wishlist"],
      },
    ],
    sitemap: siteUrl("/sitemap.xml"),
  };
}
