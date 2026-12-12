import { PackageCheck, RotateCcw, SearchCheck, ShieldCheck, type LucideIcon } from "lucide-react";
import { Container } from "@/components/ui/container";

export interface Promise {
  icon: LucideIcon;
  title: string;
  body: string;
}

/** From the owner's design upload: commitments strip. No delivery-time promises. */
export const DEFAULT_PROMISES: Promise[] = [
  { icon: PackageCheck, title: "Tracked delivery", body: "Suppliers ship direct. Tracking shows with your order." },
  { icon: ShieldCheck, title: "Secure checkout", body: "Checkout runs through the NED SPEND backend." },
  { icon: SearchCheck, title: "Availability checking", body: "Stock is confirmed before an order goes through." },
  { icon: RotateCcw, title: "Returns via support", body: "Start a return from your order or message support." },
];

/**
 * @ployComponent
 * @ployComponentId home-promises
 * @ployComponentType section
 * @ployComponentDescription Four shopping commitments in a light strip (icon, title, one line). Scrolls sideways on phones. Props: items.
 * @ployComponentTags homepage trust
 * @ployComponentStatus stable
 */
export function HomePromises({ items = DEFAULT_PROMISES }: { items?: Promise[] }) {
  return (
    <section aria-labelledby="home-promises-title" className="home-promises mt-10">
      <Container>
        <h2 id="home-promises-title" className="sr-only">
          How shopping with NED SPEND works
        </h2>
        <ul className="grid grid-cols-1 gap-3 rounded-card border border-ploy-border-primary bg-ploy-neutral-primary-s2 p-4 sm:grid-cols-2 md:p-5 lg:grid-cols-4">
          {items.map(({ icon: Icon, title, body }) => (
            <li key={title} className="flex items-start gap-3 p-2">
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-ploy-neutral-primary-s0 text-ploy-accent-primary">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <span>
                <span className="block text-base font-bold">{title}</span>
                <span className="block text-sm text-ploy-text-secondary">{body}</span>
              </span>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
