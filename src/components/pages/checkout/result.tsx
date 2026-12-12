import { Container } from "@/components/ui/container";
import { StoreShell } from "@/components/layout/store-shell";
import { ButtonLink } from "@/components/ui/button";
import { siteLinks } from "@/lib/backend";

export function CheckoutResultPage({ ok }: { ok: boolean }) {
  return (
    <StoreShell activeTab="cart"><Container className="py-16">
      <div className="mx-auto max-w-xl rounded-card bg-ploy-neutral-primary-s2 p-8 text-center md:p-12">
        <h1 className="font-heading typography-heading text-4xl">{ok ? "Order received" : "Checkout cancelled"}</h1>
        <p className="mt-3 text-ploy-text-secondary">{ok
          ? "Thanks for shopping NED SPEND. Your order, package tracking and returns live in your account here."
          : "Nothing was charged. Your cart is still here when you're ready."}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {ok ? <ButtonLink href={siteLinks.orders} size="lg">View orders and tracking</ButtonLink>
              : <ButtonLink href="/cart" size="lg">Back to cart</ButtonLink>}
          <ButtonLink href="/deals" variant="secondary" size="lg">Keep shopping</ButtonLink>
        </div>
      </div>
    </Container></StoreShell>
  );
}
