interface SiteConfig {
  name: string;
  description: string;
  // URL(s) of an existing sitemap to mirror at /sitemap.xml with hosts
  // rewritten to this site's domain. Empty to disable.
  sourceSitemapUrl: string | string[];
}

export const SITE_CONFIG: SiteConfig = {
  name: "NED SPEND",
  description:
    "Shop more. Spend less. NED SPEND: supplier-direct home, pet and car finds with tracked delivery, secure checkout and availability checked before your order is confirmed.",
  sourceSitemapUrl: "",
};
