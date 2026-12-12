import { useEffect, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Home, LayoutGrid, ShoppingCart, User, X } from "lucide-react";
import { formatPrice, getProduct, type DepartmentSlug } from "@/lib/catalog";
import { useCartCount, useCartToast, useShopHydrated } from "@/lib/store/shop-store";
import { ButtonLink } from "@/components/ui/button";
import { SiteHeader } from "./site-header";
import { SiteFooter } from "./site-footer";
import { cn } from "@/lib/utils";

type TabKey = "home" | "departments" | "cart" | "account";

function CartToast() {
  const lastAdded = useCartToast((state) => state.lastAdded);
  const dismiss = useCartToast((state) => state.dismiss);
  const product = lastAdded ? getProduct(lastAdded.slug) : undefined;

  useEffect(() => {
    if (!lastAdded) return;
    const timer = setTimeout(dismiss, 4200);
    return () => clearTimeout(timer);
  }, [lastAdded, dismiss]);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex justify-center px-4 lg:bottom-6 lg:justify-end lg:px-6">
      <AnimatePresence>
        {product && lastAdded ? (
          <motion.div
            key={lastAdded.at}
            role="status"
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
            className="pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-card bg-ploy-background-inverse p-3 text-ploy-text-inverse shadow-2xl"
          >
            <img src={product.image} alt="" width={56} height={56} className="size-14 shrink-0 rounded-xl object-cover" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-ploy-text-inverse-secondary">Added to cart</p>
              <p className="truncate text-sm font-bold">{product.name}</p>
              <p className="text-sm">{formatPrice(product.price)}</p>
            </div>
            <ButtonLink href="/cart" variant="white" size="sm">
              View cart
            </ButtonLink>
            <button type="button" aria-label="Dismiss added-to-cart message" onClick={dismiss} className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-ploy-neutral-inverse-s3">
              <X className="size-4" aria-hidden="true" />
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

function MobileTabBar({ active }: { active?: TabKey }) {
  const cartCount = useCartCount();
  const tabs: Array<{ key: TabKey; href: string; label: string; icon: typeof Home }> = [
    { key: "home", href: "/", label: "Home", icon: Home },
    { key: "departments", href: "/departments", label: "Departments", icon: LayoutGrid },
    { key: "account", href: "/account", label: "Account", icon: User },
    { key: "cart", href: "/cart", label: "Cart", icon: ShoppingCart },
  ];
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-ploy-border-primary bg-ploy-neutral-primary-s0/95 px-2 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] backdrop-blur lg:hidden"
    >
      {tabs.map(({ key, href, label, icon: Icon }) => (
        <a
          key={key}
          href={href}
          aria-label={key === "cart" && cartCount > 0 ? `Cart, ${cartCount} item${cartCount === 1 ? "" : "s"}` : undefined}
          aria-current={active === key ? "page" : undefined}
          className={cn(
            "flex flex-col items-center gap-0.5 rounded-xl py-1 text-xs font-semibold",
            active === key ? "text-ploy-accent-primary" : "text-ploy-text-secondary",
          )}
        >
          <span className="relative">
            <Icon className="size-5.5" aria-hidden="true" />
            {key === "cart" && cartCount > 0 ? (
              <span aria-hidden="true" className="absolute -top-1.5 -right-2.5 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-ploy-accent-secondary px-1 text-xs font-bold text-ploy-text-on-accent-secondary">
                {cartCount}
              </span>
            ) : null}
          </span>
          {label}
        </a>
      ))}
    </nav>
  );
}

/**
 * @ployComponent
 * @ployComponentId store-shell
 * @ployComponentType component
 * @ployComponentDescription Wraps every NED SPEND page: hydrates saved shopping state, renders SiteHeader, page content, SiteFooter, the add-to-cart toast and the mobile bottom tab bar. Props: activeTab, activeDepartment, initialQuery.
 * @ployComponentTags layout shell
 * @ployComponentStatus stable
 */
export function StoreShell({
  children,
  activeTab,
  activeDepartment,
  initialQuery,
}: {
  children: ReactNode;
  activeTab?: TabKey;
  activeDepartment?: DepartmentSlug;
  initialQuery?: string;
}) {
  useShopHydrated();
  return (
    <div className="store-shell flex min-h-screen flex-col bg-ploy-background-primary">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-[60] focus:rounded-button focus:bg-ploy-background-inverse focus:px-5 focus:py-3 focus:text-sm focus:font-bold focus:text-ploy-text-inverse"
      >
        Skip to main content
      </a>
      <SiteHeader activeDepartment={activeDepartment} initialQuery={initialQuery} />
      <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
        {children}
      </main>
      <SiteFooter />
      <CartToast />
      <MobileTabBar active={activeTab} />
    </div>
  );
}
