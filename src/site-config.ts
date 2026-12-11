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
    "Shop more. Spend less. Everyday finds from independent sellers across home, pet, car, tech, style and more.",
  sourceSitemapUrl: "",
};
