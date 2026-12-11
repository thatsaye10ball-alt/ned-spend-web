import { COLLECTION_IMAGES, HERO_IMAGE } from "@/lib/catalog";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";

export interface HeroCollection {
  title: string;
  note: string;
  href: string;
  image: string;
}

export const DEFAULT_HERO_COLLECTIONS: HeroCollection[] = [
  { title: "Home Refresh", note: "Storage and organizing bundles", href: "/c/home-kitchen", image: COLLECTION_IMAGES.home },
  { title: "Pet Cleanup Crew", note: "Fur, travel and everyday pet care", href: "/c/pet-supplies", image: COLLECTION_IMAGES.pet },
  { title: "Car Command", note: "Trunk, cabin and road-trip kits", href: "/c/car-accessories", image: COLLECTION_IMAGES.car },
];

/**
 * @ployComponent
 * @ployComponentId home-hero
 * @ployComponentType section
 * @ployComponentDescription Homepage hero: full-width promotional banner (multi-department still life on brand blue) with headline, one-line offer and two CTAs, slow ambient zoom on the photo; three collection tiles overlap its bottom edge. Props: headline, subhead, collections.
 * @ployComponentTags homepage hero promo
 * @ployComponentStatus stable
 */
export function HomeHero({
  headline = "Discover more. Spend less.",
  subhead = "Everyday finds from approved suppliers and independent sellers, with one checkout and tracking in your account.",
  collections = DEFAULT_HERO_COLLECTIONS,
}: {
  headline?: string;
  subhead?: string;
  collections?: HeroCollection[];
}) {
  return (
    <section className="home-hero pt-4 md:pt-6">
      <Container>
        <div className="home-hero__banner relative isolate overflow-hidden rounded-card bg-ploy-accent-primary">
          <img
            src={HERO_IMAGE}
            alt="Headphones, coffee set, cork yoga mat, olive tree, weekender bag, serum and folded tees on pale blue plinths"
            width={3840}
            height={1648}
            fetchPriority="high"
            className="home-hero__image absolute inset-0 -z-10 size-full object-cover object-[70%_center] md:object-right"
          />
          {/* Readability wash on small screens where the products sit behind the copy */}
          <div className="absolute inset-0 -z-10 bg-ploy-accent-primary/70 md:hidden" aria-hidden="true" />
          <div className="flex min-h-96 flex-col justify-center px-6 pt-10 pb-32 md:min-h-128 md:px-12 md:pb-36 lg:min-h-144 lg:px-16">
            <h1 className="home-hero__title font-heading typography-heading max-w-xl text-5xl text-ploy-text-on-accent-primary md:text-6xl lg:text-7xl">
              {headline}
            </h1>
            <p className="home-hero__sub mt-4 max-w-md text-lg text-ploy-text-inverse-secondary md:text-xl">{subhead}</p>
            <div className="home-hero__ctas mt-7 flex flex-wrap gap-3">
              <ButtonLink href="/deals" variant="white" size="lg">
                Shop today's deals
              </ButtonLink>
              <ButtonLink href="/departments" variant="outlineInverse" size="lg">
                Browse departments
              </ButtonLink>
            </div>
          </div>
        </div>

        <div className="relative z-10 -mt-20 grid grid-cols-1 gap-3 px-3 sm:grid-cols-3 md:-mt-24 md:gap-4 md:px-8">
          {collections.map((collection) => (
            <a
              key={collection.title}
              href={collection.href}
              className="group flex items-center gap-4 rounded-card bg-ploy-neutral-primary-s0 p-3 shadow-lg transition-shadow hover:shadow-xl sm:flex-col sm:items-stretch sm:p-4"
            >
              <span className="block aspect-square w-20 shrink-0 overflow-hidden rounded-xl sm:aspect-[4/3] sm:w-full">
                <img
                  src={collection.image}
                  alt=""
                  loading="lazy"
                  className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </span>
              <span className="flex flex-col">
                <span className="font-heading typography-heading text-xl group-hover:text-ploy-accent-primary">
                  {collection.title}
                </span>
                <span className="text-sm text-ploy-text-secondary">{collection.note}</span>
              </span>
            </a>
          ))}
        </div>
      </Container>
    </section>
  );
}
