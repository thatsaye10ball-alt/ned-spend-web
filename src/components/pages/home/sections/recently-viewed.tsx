import { Container } from "@/components/ui/container";
import { RecentlyViewed } from "@/components/commerce/recently-viewed";

/**
 * @ployComponent
 * @ployComponentId home-recently-viewed
 * @ployComponentType section
 * @ployComponentDescription Homepage wrapper for the browser-only "Recently viewed" rail; hidden for first-time visitors.
 * @ployComponentTags homepage personalisation
 * @ployComponentStatus stable
 */
export function HomeRecentlyViewed() {
  return (
    <Container className="home-recently-viewed">
      <RecentlyViewed className="mt-16" />
    </Container>
  );
}
