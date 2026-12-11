import { COLLECTION_IMAGES } from "@/lib/catalog";
import { buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/ui/container";

export interface PromoBanner {
  title: string;
  body: string;
  cta: string;
  href: string;
  image: string;
}

export const DEFAULT_PROMO_BANNERS: PromoBanner[] = [
  {
    title: "Road trips with the dog, sorted",
    body: "Seat covers, brushes and stain spray in one kit.",
    cta: "Shop pet travel",
    href: "/p/pet-car-travel-cleanup-kit",
    image: COLLECTION_IMAGES.pet,
  },
  {
    title: "A trunk that stays put",
    body: "Organizers, nets and emergency basics for every drive.",
    cta: "Shop car accessories",
    href: "/c/car-accessories",
    image: COLLECTION_IMAGES.car,
  },
];

/**
 * @ployComponent
 * @ployComponentId home-promo-banners
 * @ployComponentType section
 * @ployComponentDescription Two side-by-side full-bleed image promo banners with a dark scrim, headline, one line and a white CTA. Image eases in on hover. Props: banners.
 * @ployComponentTags homepage promo
 * @ployComponentStatus stable
 */
export function HomePromoBanners({ banners = DEFAULT_PROMO_BANNERS }: { banners?: PromoBanner[] }) {
  return (
    <section className="home-promo-banners mt-16">
      <Container className="grid gap-4 md:grid-cols-2">
        {banners.map((banner) => (
          <a
            key={banner.title}
            href={banner.href}
            className="group relative isolate flex min-h-80 flex-col justify-end overflow-hidden rounded-card p-6 text-ploy-text-inverse md:min-h-104 md:p-10"
          >
            <img
              src={banner.image}
              alt=""
              loading="lazy"
              className="absolute inset-0 -z-20 size-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <span className="absolute inset-0 -z-10 bg-gradient-to-t from-ploy-neutral-inverse via-ploy-neutral-inverse/50 to-transparent" />
            <h2 className="font-heading typography-heading max-w-md text-3xl md:text-4xl">{banner.title}</h2>
            <p className="mt-2 max-w-md text-base text-ploy-text-inverse-secondary md:text-lg">{banner.body}</p>
            {/* The whole banner is the link; this is its visual CTA. */}
            <span className={buttonVariants({ variant: "white", size: "md", className: "mt-5 self-start" })}>
              {banner.cta}
            </span>
          </a>
        ))}
      </Container>
    </section>
  );
}
