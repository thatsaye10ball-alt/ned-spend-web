import { useEffect, useState } from "react";
import { Heart, LifeBuoy, MapPin, Package, Store, UserRound, type LucideIcon } from "lucide-react";
import { getProduct, type Product } from "@/lib/catalog";
import { useShopHydrated, useShopStore } from "@/lib/store/shop-store";
import { Button, ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { StoreShell } from "@/components/layout/store-shell";
import { Breadcrumbs } from "@/components/commerce/breadcrumbs";
import { ProductGrid } from "@/components/commerce/product-grid";
import { captureAuthRedirect, isSignedIn, signIn, signInWithGoogle, signOut, signUp, siteLinks } from "@/lib/backend";
import { RecentlyViewed } from "@/components/commerce/recently-viewed";

const SHORTCUTS: { icon: LucideIcon; title: string; body: string; href: string }[] = [
  { icon: Package, title: "Orders", body: "Track, return or buy again", href: siteLinks.orders },
  { icon: Heart, title: "Saved items", body: "Things you're keeping an eye on", href: "#saved" },
  { icon: MapPin, title: "Addresses", body: "Opens with customer accounts", href: "#profile" },
  { icon: UserRound, title: "Login and security", body: "Opens with customer accounts", href: "#profile" },
  { icon: Store, title: "Sell on NED SPEND", body: "Open your own storefront", href: "/about#sell" },
  { icon: LifeBuoy, title: "Help", body: "Shipping, returns and contact", href: "/support" },
];

/**
 * @ployComponent
 * @ployComponentId account-page
 * @ployComponentType page
 * @ployComponentDescription Customer account at /account: a sign-in panel (inputs disabled, real auth comes with Supabase), account shortcut tiles, an orders empty state (#orders), saved items from the browser (#saved), a profile section (#profile) and recently viewed.
 * @ployComponentTags page account
 * @ployComponentStatus experimental
 */
export function AccountPage() {
  const hydrated = useShopHydrated();
  const saved = useShopStore((state) => state.saved);
  const [notice, setNotice] = useState("");
  const [signedIn, setSignedIn] = useState(false);
  const [mode, setMode] = useState<"in" | "up">("in");
  useEffect(() => { Promise.resolve().then(() => { if (captureAuthRedirect()) { setSignedIn(true); setNotice("Signed in with Google. Your orders and tracking are ready."); } }); }, []);
  const savedProducts = saved.map((slug) => getProduct(slug)).filter((product): product is Product => Boolean(product));

  return (
    <StoreShell activeTab="account">
      <Container className="account-page py-8 md:py-10">
        <Breadcrumbs items={[{ label: "Your account" }]} />

        <div className="mt-5 grid gap-6 lg:grid-cols-12">
          <section className="rounded-card bg-ploy-neutral-inverse p-7 text-ploy-text-inverse md:p-10 lg:col-span-5">
            <h1 className="font-heading typography-heading text-4xl md:text-5xl">Your account</h1>
            <p className="mt-3 text-ploy-text-inverse-secondary">
              Orders, package tracking and returns live here in your NED SPEND account.
            </p>
            {signedIn || isSignedIn() ? (
              <div className="mt-6 flex flex-col gap-3">
                <p role="status" className="text-sm font-semibold">You are signed in.</p>
                <ButtonLink href={siteLinks.orders} size="lg">View orders and tracking</ButtonLink>
                <Button variant="white" size="lg" onClick={() => { signOut(); setSignedIn(false); }}>Sign out</Button>
              </div>
            ) : (
            <form
              className="mt-6 flex flex-col gap-3"
              onSubmit={async (event) => {
                event.preventDefault();
                const f = new FormData(event.currentTarget);
                try {
                  if (mode === "in") { await signIn(String(f.get("email") ?? ""), String(f.get("password") ?? "")); setSignedIn(true); setNotice("Signed in. Your orders and tracking are ready."); }
                  else { const r = await signUp(String(f.get("email") ?? ""), String(f.get("password") ?? "")); setSignedIn(r === "signed-in"); setNotice(r === "signed-in" ? "Account created. You are signed in." : "Check your email to confirm your account, then sign in."); }
                } catch (e) { setNotice(e instanceof Error ? e.message : "Sign-in failed."); }
              }}
            >
              <label className="sr-only" htmlFor="account-email">Email</label>
              <input id="account-email" name="email" type="email" required autoComplete="email" placeholder="you@example.com"
                className="h-12 rounded-input bg-ploy-neutral-primary-s0 px-5 text-ploy-text-primary placeholder:text-ploy-text-secondary" />
              <label className="sr-only" htmlFor="account-password">Password</label>
              <input id="account-password" name="password" type="password" required minLength={8}
                autoComplete={mode === "in" ? "current-password" : "new-password"} placeholder="Password"
                className="h-12 rounded-input bg-ploy-neutral-primary-s0 px-5 text-ploy-text-primary placeholder:text-ploy-text-secondary" />
              <Button type="submit" variant="white" size="lg">{mode === "in" ? "Sign in" : "Create account"}</Button>
              <Button type="button" size="lg" onClick={() => signInWithGoogle().catch(() => setNotice("Google sign-in unavailable right now."))}>Continue with Google</Button>
              <button type="button" className="text-sm font-semibold underline" onClick={() => setMode(mode === "in" ? "up" : "in")}>
                {mode === "in" ? "New here? Create account" : "Already have an account? Sign in"}
              </button>
              {notice ? <p role="status" className="text-sm text-ploy-text-inverse-secondary">{notice}</p> : null}
            </form>
            )}
          </section>

          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:col-span-7">
            {SHORTCUTS.map(({ icon: Icon, title, body, href }) => (
              <a
                key={title}
                href={href}
                className="group flex flex-col gap-3 rounded-card bg-ploy-neutral-primary-s2 p-5 transition-colors hover:bg-ploy-accent-primary-50"
              >
                <span className="grid size-11 place-items-center rounded-full bg-ploy-neutral-primary-s0 text-ploy-accent-primary">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <span>
                  <span className="block font-bold group-hover:text-ploy-accent-primary">{title}</span>
                  <span className="block text-sm text-ploy-text-secondary">{body}</span>
                </span>
              </a>
            ))}
          </div>
        </div>

        <section id="orders" className="mt-16 scroll-mt-36">
          <h2 className="font-heading typography-heading text-3xl">Orders</h2>
          <div className="mt-5 rounded-card border border-dashed border-ploy-border-primary p-8 text-center">
            <p className="font-bold">Your orders and tracking</p>
            <p className="mx-auto mt-1 max-w-md text-sm text-ploy-text-secondary">
Package tracking, returns and refunds are handled with your order here.
            </p>
            <ButtonLink href={siteLinks.orders} className="mt-5">
              View orders and tracking
            </ButtonLink>
          </div>
        </section>

        <section id="saved" className="mt-16 scroll-mt-36">
          <h2 className="mb-5 font-heading typography-heading text-3xl">
            Saved items
            {hydrated && savedProducts.length ? (
              <span className="sr-only"> ({savedProducts.length} saved)</span>
            ) : null}
          </h2>
          {hydrated && savedProducts.length ? (
            <ProductGrid products={savedProducts} columns={5} />
          ) : (
            <div className="rounded-card bg-ploy-neutral-primary-s2 p-8 text-center">
              <p className="font-bold">Nothing saved yet</p>
              <p className="mt-1 text-sm text-ploy-text-secondary">Tap the heart on any product to keep it here.</p>
              <ButtonLink href="/deals" className="mt-5">
                Browse deals
              </ButtonLink>
            </div>
          )}
        </section>

        <section id="profile" className="mt-16 scroll-mt-36 rounded-card bg-ploy-neutral-primary-s2 p-6 md:p-8">
          <h2 className="font-heading typography-heading text-3xl">Profile and addresses</h2>
          <p className="mt-2 max-w-2xl text-ploy-text-secondary">
            Names, shipping addresses and login details will live here once accounts are connected. Until then, only your cart and saved items are kept in this browser.
          </p>
        </section>

        <RecentlyViewed className="mt-16" />
      </Container>
    </StoreShell>
  );
}
