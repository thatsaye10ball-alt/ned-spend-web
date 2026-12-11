import { StoreShell } from "@/components/layout/store-shell";
import { HomeHero } from "./sections/hero";
import { HomePromises } from "./sections/promises";
import { HomeTrending } from "./sections/trending";
import { HomeDeals } from "./sections/deals";
import { HomeDepartments } from "./sections/departments";
import { HomeRecommended } from "./sections/recommended";
import { HomeBestSellers } from "./sections/best-sellers";
import { HomeSellerSpotlight } from "./sections/seller-spotlight";
import { HomeNewArrivals } from "./sections/new-arrivals";
import { HomeRecentlyViewed } from "./sections/recently-viewed";
import { PromoBanners as HomePromoBanners } from "@/components/sections/promo-banners";

/**
 * @ployComponent
 * @ployComponentId home-page
 * @ployComponentType page
 * @ployComponentDescription NED SPEND homepage: promotional hero with collection tiles, promises strip, trending, today's deals, popular departments, recommended, best sellers, seller spotlight, new arrivals, recently viewed and how-it-works, inside the StoreShell.
 * @ployComponentTags homepage commerce
 * @ployComponentStatus stable
 */
export function HomePage() {
  return (
    <StoreShell activeTab="home">
      <HomeHero />
      <HomePromises />
      <HomeTrending />
      <HomeDeals />
      <HomeDepartments />
      <HomeRecommended />
      <HomePromoBanners />
      <HomeBestSellers />
      <HomeSellerSpotlight />
      <HomeNewArrivals />
      <HomeRecentlyViewed />
    </StoreShell>
  );
}
