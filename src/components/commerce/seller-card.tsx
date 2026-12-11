import { BadgeCheck } from "lucide-react";
import { getDepartment, productsBySeller, type Seller } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import { DemoTag } from "./demo-tag";

/**
 * @ployComponent
 * @ployComponentId seller-card
 * @ployComponentType component
 * @ployComponentDescription Seller storefront card: cover image, a round store avatar built from the cover, store name, tagline, departments and product count. The whole card links to /sellers/{slug}. First-party stores get a "Run by NED SPEND" mark; demo sellers get the Demo tag.
 * @ployComponentTags commerce sellers marketplace
 * @ployComponentStatus stable
 */
export function SellerCard({ seller, className }: { seller: Seller; className?: string }) {
  const count = productsBySeller(seller.slug).length;
  const departmentNames = seller.departments
    .map((slug) => getDepartment(slug)?.name)
    .filter(Boolean)
    .join(" · ");

  return (
    <a
      href={`/sellers/${seller.slug}`}
      className={cn(
        "seller-card group flex flex-col overflow-hidden rounded-card bg-ploy-neutral-primary-s0 text-ploy-text-primary transition-shadow hover:shadow-xl",
        className,
      )}
    >
      <span className="relative block aspect-[16/9] overflow-hidden bg-ploy-neutral-primary-s3">
        <img
          src={seller.cover}
          alt=""
          loading="lazy"
          className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        {!seller.firstParty ? <DemoTag className="absolute top-3 left-3" /> : null}
      </span>
      <span className="flex flex-1 flex-col gap-1.5 p-5">
        <span className="flex items-center gap-1.5 text-lg font-bold group-hover:text-ploy-accent-primary">
          {seller.name}
          {seller.firstParty ? <BadgeCheck className="size-5 text-ploy-accent-primary" aria-label="Run by NED SPEND" /> : null}
        </span>
        <span className="text-sm text-ploy-text-secondary">{seller.tagline}</span>
        <span className="mt-auto pt-3 text-xs font-semibold text-ploy-text-secondary">
          {departmentNames} · {count} {count === 1 ? "product" : "products"}
        </span>
      </span>
    </a>
  );
}
