import { useEffect, useId, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { ChevronDown, Heart, LayoutGrid, Menu, Search, ShoppingCart, User, X } from "lucide-react";
import { departments, getDepartment, productsInDepartment, type DepartmentSlug } from "@/lib/catalog";
import { useCartCount, useShopHydrated, useShopStore } from "@/lib/store/shop-store";
import { Logo } from "@/components/ui/logo";
import { Container } from "@/components/ui/container";
import { DepartmentIcon } from "@/components/commerce/department-icon";
import { formatPrice } from "@/lib/catalog";
import { cn } from "@/lib/utils";

export interface SiteHeaderProps {
  /** Pre-fills the search box (search results page). */
  initialQuery?: string;
  /** Highlights the current department in the nav. */
  activeDepartment?: DepartmentSlug;
}

function SearchForm({ initialQuery = "", className }: { initialQuery?: string; className?: string }) {
  // Desktop and mobile search render together, so the id must be unique.
  const inputId = useId();
  return (
    <form action="/search" method="get" role="search" className={cn("site-search relative flex items-center", className)}>
      <label htmlFor={inputId} className="sr-only">
        Search NED SPEND
      </label>
      <Search className="pointer-events-none absolute left-4 size-5 text-ploy-text-secondary" aria-hidden="true" />
      <input
        id={inputId}
        name="q"
        type="search"
        autoComplete="off"
        enterKeyHint="search"
        defaultValue={initialQuery}
        placeholder="Search products, sellers and departments"
        className="h-12 w-full rounded-input border-2 border-ploy-accent-primary bg-ploy-input-background pr-28 pl-12 text-base text-ploy-text-primary placeholder:text-ploy-text-secondary focus:bg-ploy-neutral-primary-s0 focus-visible:outline-offset-0"
      />
      <button
        type="submit"
        className="typography-button absolute right-1.5 h-9 rounded-button bg-ploy-accent-primary px-5 text-sm text-ploy-text-on-accent-primary hover:bg-ploy-accent-primary-700"
      >
        Search
      </button>
    </form>
  );
}

function CountBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span aria-hidden="true" className="absolute -top-1.5 -right-2 grid h-5 min-w-5 place-items-center rounded-full bg-ploy-accent-secondary px-1 text-xs font-bold text-ploy-text-on-accent-secondary">
      {count > 99 ? "99+" : count}
    </span>
  );
}

/** Mega menu panel: department list on the left, sub-categories and picks on the right. */
function MegaPanel({
  active,
  onActivate,
}: {
  active: DepartmentSlug;
  onActivate: (slug: DepartmentSlug) => void;
}) {
  const department = getDepartment(active) ?? departments[0];
  const picks = productsInDepartment(department.slug).slice(0, 3);
  return (
    <div className="grid grid-cols-12 gap-8 py-8">
      <ul className="col-span-3 flex flex-col gap-0.5 border-r border-ploy-border-primary pr-6">
        {departments.map((item) => (
          <li key={item.slug}>
            <a
              href={`/c/${item.slug}`}
              onMouseEnter={() => onActivate(item.slug)}
              onFocus={() => onActivate(item.slug)}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-base font-semibold",
                item.slug === department.slug
                  ? "bg-ploy-accent-primary-50 text-ploy-accent-primary"
                  : "text-ploy-text-primary hover:bg-ploy-neutral-primary-s2",
              )}
            >
              <DepartmentIcon name={item.icon} className="size-5" />
              {item.name}
            </a>
          </li>
        ))}
        <li className="mt-2 border-t border-ploy-border-primary pt-2">
          <a href="/departments" className="block px-3 py-2 text-sm font-bold text-ploy-accent-primary hover:underline">
            Browse all departments
          </a>
        </li>
      </ul>
      <div className="col-span-3">
        <p className="font-heading typography-heading text-2xl">{department.name}</p>
        <p className="mt-2 text-sm text-ploy-text-secondary">{department.blurb}</p>
        <ul className="mt-5 flex flex-col gap-2.5">
          {department.subcategories.map((sub) => (
            <li key={sub}>
              <a
                href={`/c/${department.slug}?sub=${encodeURIComponent(sub)}`}
                className="text-base text-ploy-text-primary hover:text-ploy-accent-primary hover:underline"
              >
                {sub}
              </a>
            </li>
          ))}
          <li>
            <a href={`/c/${department.slug}`} className="text-base font-bold text-ploy-accent-primary hover:underline">
              Shop all {department.name}
            </a>
          </li>
        </ul>
      </div>
      <div className="col-span-6 grid grid-cols-3 gap-4">
        {picks.map((product) => (
          <a key={product.slug} href={`/p/${product.slug}`} className="group flex flex-col gap-2">
            <span className="aspect-square overflow-hidden rounded-card bg-ploy-neutral-primary-s3">
              <img
                src={product.image}
                alt=""
                width={400}
                height={400}
                loading="lazy"
                decoding="async"
                className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            </span>
            <span className="line-clamp-2 text-sm font-semibold group-hover:underline">{product.name}</span>
            <span className="text-sm font-bold">{formatPrice(product.price)}</span>
          </a>
        ))}
      </div>
    </div>
  );
}

/**
 * @ployComponent
 * @ployComponentId site-header
 * @ployComponentType component
 * @ployComponentDescription NED SPEND store header: announcement bar (with prototype notice), sticky main bar with logo, pill search, account, saved and cart counts, then a department nav row whose items open a full-width mega menu (department list, sub-categories, three product picks). On mobile: menu drawer with every department, full-width search and a swipeable department chip rail. Props: initialQuery, activeDepartment.
 * @ployComponentTags layout navigation header mega-menu
 * @ployComponentStatus stable
 */
export function SiteHeader({ initialQuery, activeDepartment }: SiteHeaderProps) {
  const cartCount = useCartCount();
  const hydrated = useShopHydrated();
  const savedCount = useShopStore((state) => state.saved.length);
  const [megaOpen, setMegaOpen] = useState(false);
  const [megaDept, setMegaDept] = useState<DepartmentSlug>(activeDepartment ?? "home-kitchen");
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const openMega = (slug?: DepartmentSlug) => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    if (slug) setMegaDept(slug);
    setMegaOpen(true);
  };
  const scheduleClose = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setMegaOpen(false), 140);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMegaOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      {/* Announcement bar */}
      <div className="site-header__announce bg-ploy-background-inverse text-ploy-text-inverse">
        <Container className="flex h-9 items-center justify-between gap-4 text-xs font-semibold md:text-sm">
          <p className="truncate">
            <span className="mr-2 rounded-button bg-ploy-accent-primary px-2 py-0.5 text-xs">Prototype</span>
            Demo catalog for preview. Availability is checked before any order is confirmed.
          </p>
          <nav aria-label="Utility" className="hidden shrink-0 items-center gap-5 md:flex">
            <a href="/deals" className="hover:underline">
              Today's deals
            </a>
            <a href="/sellers" className="hover:underline">
              Sell on NED SPEND
            </a>
            <a href="/support" className="hover:underline">
              Help
            </a>
          </nav>
        </Container>
      </div>

      <header className="site-header sticky top-0 z-40 border-b border-ploy-border-primary bg-ploy-neutral-primary-s0/95 backdrop-blur">
        {/* Main bar */}
        <Container className="flex h-18 items-center gap-3 md:gap-6">
          <Dialog.Root>
            <Dialog.Trigger asChild>
              <button
                type="button"
                aria-label="Open menu"
                className="grid size-11 place-items-center rounded-full hover:bg-ploy-neutral-primary-s3 lg:hidden"
              >
                <Menu className="size-6" aria-hidden="true" />
              </button>
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="fixed inset-0 z-50 bg-ploy-background-inverse/50 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
              <Dialog.Content className="fixed inset-y-0 left-0 z-50 flex w-[88vw] max-w-sm flex-col overflow-y-auto bg-ploy-neutral-primary-s0 data-[state=open]:animate-in data-[state=open]:slide-in-from-left">
                <div className="flex items-center justify-between border-b border-ploy-border-primary p-4">
                  <Dialog.Title asChild>
                    <span>
                      <Logo size="sm" showTagline={false} />
                    </span>
                  </Dialog.Title>
                  <Dialog.Close
                    aria-label="Close menu"
                    className="grid size-11 place-items-center rounded-full hover:bg-ploy-neutral-primary-s3"
                  >
                    <X className="size-5" aria-hidden="true" />
                  </Dialog.Close>
                </div>
                <Dialog.Description className="sr-only">Shop by department and account links</Dialog.Description>
                <nav aria-label="Departments" className="flex flex-col p-2">
                  <a href="/deals" className="rounded-xl px-3 py-3 text-base font-bold text-ploy-accent-secondary">
                    Today's deals
                  </a>
                  {departments.map((department) => (
                    <a
                      key={department.slug}
                      href={`/c/${department.slug}`}
                      className="flex items-center gap-3 rounded-xl px-3 py-3 text-base font-semibold hover:bg-ploy-neutral-primary-s2"
                    >
                      <DepartmentIcon name={department.icon} className="size-5 text-ploy-accent-primary" />
                      {department.name}
                    </a>
                  ))}
                  <a href="/departments" className="rounded-xl px-3 py-3 text-base font-bold text-ploy-accent-primary">
                    All departments
                  </a>
                </nav>
                <div className="mt-auto flex flex-col gap-1 border-t border-ploy-border-primary p-2">
                  {[
                    ["/account", "Your account"],
                    ["/sellers", "Sellers"],
                    ["/about", "About NED SPEND"],
                    ["/support", "Help & support"],
                  ].map(([href, label]) => (
                    <a key={href} href={href} className="rounded-xl px-3 py-2.5 text-sm font-semibold hover:bg-ploy-neutral-primary-s2">
                      {label}
                    </a>
                  ))}
                </div>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>

          <Logo className="mr-auto lg:mr-0" showTagline={false} />

          <button
            type="button"
            onClick={() => (megaOpen ? setMegaOpen(false) : openMega())}
            aria-expanded={megaOpen}
            aria-controls="departments-mega-menu"
            className="hidden h-11 shrink-0 items-center gap-2 rounded-button bg-ploy-neutral-primary-s3 px-4 text-sm font-bold hover:bg-ploy-neutral-primary-s4 lg:flex"
          >
            <LayoutGrid className="size-4" aria-hidden="true" />
            All departments
          </button>

          <SearchForm initialQuery={initialQuery} className="hidden flex-1 md:flex" />

          <nav aria-label="Account" className="flex items-center gap-1 md:gap-2">
            <a
              href="/account"
              className="hidden min-h-11 flex-col items-center justify-center rounded-xl px-2.5 py-1 text-xs font-semibold hover:bg-ploy-neutral-primary-s3 md:flex"
            >
              <User className="size-5.5" aria-hidden="true" />
              Account
            </a>
            <a
              href="/account#saved"
              aria-label={hydrated && savedCount > 0 ? `Saved items, ${savedCount} saved` : "Saved items"}
              className="hidden min-h-11 flex-col items-center justify-center rounded-xl px-2.5 py-1 text-xs font-semibold hover:bg-ploy-neutral-primary-s3 sm:flex"
            >
              <span className="relative">
                <Heart className="size-5.5" aria-hidden="true" />
                <CountBadge count={hydrated ? savedCount : 0} />
              </span>
              Saved
            </a>
            <a
              href="/cart"
              aria-label={cartCount > 0 ? `Cart, ${cartCount} item${cartCount === 1 ? "" : "s"}` : "Cart"}
              className="flex min-h-11 flex-col items-center justify-center rounded-xl px-2.5 py-1 text-xs font-semibold hover:bg-ploy-neutral-primary-s3"
            >
              <span className="relative">
                <ShoppingCart className="size-5.5" aria-hidden="true" />
                <CountBadge count={cartCount} />
              </span>
              Cart
            </a>
          </nav>
        </Container>

        {/* Mobile search */}
        <Container className="pb-3 md:hidden">
          <SearchForm initialQuery={initialQuery} />
        </Container>

        {/* Department row */}
        <div className="border-t border-ploy-border-primary" onMouseLeave={scheduleClose}>
          <Container>
            <nav
              aria-label="Departments"
              className="flex items-center gap-1 overflow-x-auto py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              <a
                href="/deals"
                className="shrink-0 rounded-button bg-ploy-accent-secondary-50 px-3.5 py-2 text-sm font-bold text-ploy-accent-secondary hover:bg-ploy-accent-secondary-100"
              >
                Deals
              </a>
              {departments.map((department) => (
                <a
                  key={department.slug}
                  href={`/c/${department.slug}`}
                  onMouseEnter={() => openMega(department.slug)}
                  onFocus={() => openMega(department.slug)}
                  aria-current={activeDepartment === department.slug ? "page" : undefined}
                  className={cn(
                    "flex shrink-0 items-center gap-1 rounded-button px-3.5 py-2 text-sm font-semibold",
                    activeDepartment === department.slug
                      ? "bg-ploy-background-inverse text-ploy-text-inverse"
                      : "hover:bg-ploy-neutral-primary-s3",
                  )}
                >
                  {department.name}
                  <ChevronDown className="hidden size-3.5 opacity-60 lg:block" aria-hidden="true" />
                </a>
              ))}
              <a href="/search?sort=new" className="shrink-0 rounded-button px-3.5 py-2 text-sm font-semibold hover:bg-ploy-neutral-primary-s3">
                New arrivals
              </a>
              <a href="/sellers" className="shrink-0 rounded-button px-3.5 py-2 text-sm font-semibold hover:bg-ploy-neutral-primary-s3">
                Sellers
              </a>
            </nav>
          </Container>

          {/* Mega menu (desktop) */}
          <div
            id="departments-mega-menu"
            role="region"
            aria-label="Departments menu"
            onMouseEnter={() => openMega()}
            className={cn(
              "absolute inset-x-0 top-full hidden border-b border-ploy-border-primary bg-ploy-neutral-primary-s0 shadow-xl lg:block",
              megaOpen ? "visible opacity-100" : "invisible opacity-0",
              "transition-opacity duration-150",
            )}
          >
            <Container>
              <MegaPanel active={megaDept} onActivate={setMegaDept} />
            </Container>
          </div>
        </div>
      </header>
    </>
  );
}
