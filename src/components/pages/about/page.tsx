import { useState, type FormEvent } from "react";
import { HERO_IMAGE } from "@/lib/catalog";
import { submitForm } from "@/lib/ploy-forms/submit-form";
import { Button, ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { StoreShell } from "@/components/layout/store-shell";
import { Breadcrumbs } from "@/components/commerce/breadcrumbs";

const HOW_IT_WORKS = [
  { title: "Shop and pay NED SPEND", body: "One checkout, one order, tracked in your account. Even when your cart holds items from several sellers." },
  { title: "Suppliers ship direct", body: "Approved suppliers pack and ship straight to your door, so your order doesn't wait in a middle warehouse." },
  { title: "Track and return fairly", body: "Tracking updates land in your account, and every return request is reviewed fairly." },
];

const PRICING_RULES = [
  { title: "Real compare-at prices", body: "A deal only shows when the price is genuinely lower than the compare-at price." },
  { title: "No pressure tactics", body: "No ticking timers, no \"only 2 left\", and no invented reviews or ratings. You shop at your own pace." },
  { title: "Honest availability", body: "Stock shows as checking until the supplier confirms it." },
];

const inputClass =
  "h-12 w-full rounded-input border border-ploy-input-border bg-ploy-neutral-primary-s0 px-5 text-base text-ploy-text-primary placeholder:text-ploy-text-secondary";

/**
 * @ployComponent
 * @ployComponentId about-page
 * @ployComponentType page
 * @ployComponentDescription About NED SPEND at /about: image banner with brand line, how the marketplace works (three short blocks), the honest-pricing rules, and a #sell section with a seller interest form (Ploy form "seller-interest").
 * @ployComponentTags page about sellers form
 * @ployComponentStatus stable
 */
export function AboutPage() {
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries()) as Record<string, string>;
    setStatus("sending");
    try {
      await submitForm("seller-interest", data);
      setStatus("sent");
      form.reset();
    } catch {
      setStatus("error");
    }
  }

  return (
    <StoreShell>
      <Container className="about-page py-8 md:py-10">
        <Breadcrumbs items={[{ label: "About NED SPEND" }]} />

        <header className="relative isolate mt-5 flex min-h-96 flex-col justify-end overflow-hidden rounded-card bg-ploy-accent-primary p-7 text-ploy-text-on-accent-primary md:min-h-128 md:p-12">
          <img
            src={HERO_IMAGE}
            alt=""
            width={3840}
            height={1648}
            className="absolute inset-0 -z-20 size-full object-cover object-right"
          />
          <span className="absolute inset-0 -z-10 bg-gradient-to-r from-ploy-accent-primary via-ploy-accent-primary/70 to-transparent" />
          <h1 className="max-w-2xl font-heading typography-heading text-5xl md:text-7xl">Shop more. Spend less.</h1>
          <p className="mt-4 max-w-xl text-lg md:text-xl">
            NED SPEND is one marketplace for everyday home, pet and car finds, shipped direct by suppliers and tracked
            with your order.
          </p>
        </header>

        <section className="mt-16">
          <h2 className="font-heading typography-heading text-3xl md:text-5xl">How NED SPEND works</h2>
          <ol className="mt-8 grid list-none gap-4 md:grid-cols-3">
            {HOW_IT_WORKS.map((item, index) => (
              <li key={item.title} className="rounded-card border border-ploy-border-primary bg-ploy-neutral-primary-s2 p-6 md:p-8">
                <span
                  aria-hidden="true"
                  className="mb-4 grid size-10 place-items-center rounded-full bg-ploy-accent-primary font-heading text-lg font-bold text-ploy-text-on-accent-primary"
                >
                  {index + 1}
                </span>
                <h3 className="font-heading typography-heading text-2xl">{item.title}</h3>
                <p className="mt-3 text-base text-ploy-text-secondary">{item.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-16 rounded-card bg-ploy-accent-secondary-50 p-6 md:p-12">
          <h2 className="max-w-2xl font-heading typography-heading text-3xl text-ploy-accent-secondary md:text-5xl">Genuine discounts only</h2>
          <div className="mt-8 grid gap-8 md:grid-cols-3">
            {PRICING_RULES.map((rule) => (
              <div key={rule.title}>
                <h3 className="text-xl font-bold">{rule.title}</h3>
                <p className="mt-2 text-ploy-text-secondary">{rule.body}</p>
              </div>
            ))}
          </div>
          <ButtonLink href="/deals" variant="deal" size="lg" className="mt-8">
            See today's deals
          </ButtonLink>
        </section>

        <section id="sell" className="mt-16 grid scroll-mt-36 gap-8 rounded-card bg-ploy-neutral-inverse p-6 text-ploy-text-inverse md:p-12 lg:grid-cols-2">
          <div>
            <h2 className="font-heading typography-heading text-4xl md:text-5xl">Sell on NED SPEND</h2>
            <p className="mt-4 text-lg text-ploy-text-inverse-secondary">
              Get your own storefront on NED SPEND. Shoppers pay once through secure checkout, you ship direct with
              tracking. Tell us what you sell and we'll be in touch as seller onboarding opens.
            </p>
            <ButtonLink href="/sellers" variant="outlineInverse" size="md" className="mt-6">
              See seller storefronts
            </ButtonLink>
          </div>
          <form onSubmit={onSubmit} className="flex flex-col gap-3 rounded-card bg-ploy-neutral-primary-s0 p-5 text-ploy-text-primary md:p-7">
            <label className="flex flex-col gap-1.5 text-sm font-semibold">
              Your name
              <input name="name" required autoComplete="name" className={inputClass} />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-semibold">
              Business email
              <input name="email" type="email" required autoComplete="email" className={inputClass} />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-semibold">
              Store name
              <input name="store" required autoComplete="organization" className={inputClass} />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-semibold">
              What do you sell?
              <textarea
                name="products"
                rows={3}
                className="w-full rounded-xl border border-ploy-input-border bg-ploy-neutral-primary-s0 px-5 py-3 text-base placeholder:text-ploy-text-secondary"
              />
            </label>
            <Button type="submit" size="lg" disabled={status === "sending"} className="mt-2">
              {status === "sending" ? "Sending" : "Apply to sell"}
            </Button>
            {status === "sent" ? (
              <p role="status" className="text-sm font-semibold text-ploy-accent-tertiary">
                Thanks. We'll reply by email.
              </p>
            ) : null}
            {status === "error" ? (
              <p role="alert" className="text-sm font-semibold text-ploy-accent-secondary">
                That didn't send. Please try again.
              </p>
            ) : null}
          </form>
        </section>
      </Container>
    </StoreShell>
  );
}
