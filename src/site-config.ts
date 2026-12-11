interface SiteConfig {
  name: string;
  description: string;
  // URL(s) of an existing sitemap to mirror at /sitemap.xml with hosts
  // rewritten to this site's domain. Empty to disable.
  sourceSitemapUrl: string | string[];
}

// TODO: Replace `name` and `description` with the client's own. These drive
// the <title> suffix, the meta description, Open Graph tags, and llms.txt.
// The starter values below are placeholders. The title suffix, meta
// description and llms.txt drop them. The home page title still shows `name`
// until you replace it.
export const SITE_CONFIG: SiteConfig = {
  name: "Ploy Astro Starter",
  description:
    "A production-ready Astro starter for marketing sites, built to deploy on Ploy.",
  sourceSitemapUrl: "",
};
