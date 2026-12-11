// NED SPEND — mobile bottom tab bar (Temu/Amazon-app style).
//
// Phones only (hidden on desktop via md:hidden): Home, Categories,
// Cart, Account — fixed to the bottom of the screen so the store
// feels like a shopping app. Rendered from the root layout so it is
// on every page, not just the homepage.
//
// The cart count reads the same localStorage cart ("ned-spend-cart")
// the homepage uses, on mount and whenever the tab regains focus or
// another tab changes storage — the badge is hidden until the cart
// has loaded, so it never pops from 0 after mount. No fake counts:
// with an empty cart there is no badge at all.
//
// Routes only — no behaviour change: Home → /, Categories → the
// departments section on the homepage (or a category page when
// already on one), Cart → /checkout (the cart summary lives there),
// Account → /account/orders (sign-in prompt when not signed in).

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Home, LayoutGrid, ShoppingCart, UserRound } from "lucide-react";
import { readCart } from "../lib/cart";

const TABS = [
  { label: "Home", href: "/", icon: Home },
  { label: "Categories", href: "/#departments", icon: LayoutGrid },
  { label: "Checkout", href: "/checkout", icon: ShoppingCart },
  { label: "Account", href: "/account/orders", icon: UserRound },
] as const;

export function MobileTabBar() {
  const pathname = usePathname();
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    const refresh = () => {
      try {
        setCount(Object.values(readCart()).reduce((a, b) => a + b, 0));
      } catch {
        setCount(0);
      }
    };
    refresh();
    window.addEventListener("focus", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [pathname]);

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    if (href === "/#departments") return pathname.startsWith("/category");
    if (href === "/checkout") return pathname === "/checkout";
    return pathname.startsWith("/account") || pathname.startsWith("/auth");
  };

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-30 flex items-stretch border-t border-brand-line bg-white/95 px-1 pb-[max(env(safe-area-inset-bottom),6px)] pt-1 shadow-[0_-8px_28px_rgba(23,63,112,0.14)] backdrop-blur-xl md:hidden"
      aria-label="Mobile navigation"
    >
      {TABS.map(({ label, href, icon: Icon }) => {
        const active = isActive(href);
        return (
          <Link
            key={label}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`relative mx-1 my-1.5 flex min-h-[52px] flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl py-1.5 active:scale-[0.97] text-[10px] font-bold no-underline transition-colors ${
              active ? "bg-brand-soft text-brand" : "text-[#68758a] active:bg-brand-pale"
            }`}
          >
            <span className="relative">
              <Icon size={22} />
              {label === "Checkout" && count !== null && count > 0 && (
                <b className="absolute -right-2.5 -top-1.5 grid h-[17px] min-w-[17px] place-items-center rounded-full bg-[#ffb52e] px-1 text-[10px] leading-none text-[#132b50]">
                  {count > 99 ? "99+" : count}
                </b>
              )}
            </span>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
