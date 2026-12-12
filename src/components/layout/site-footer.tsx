import { useState, type FormEvent } from "react";
import { submitForm } from "@/lib/ploy-forms/submit-form";
import { backendLinks } from "@/lib/backend";
import { departments } from "@/lib/catalog";
import { Container } from "@/components/ui/container";
import { Logo } from "@/components/ui/logo";
import { Button } from "@/components/ui/button";

const FOOTER_COLUMNS: Array<{ title: string; links: Array<[string, string]> }> = [
  {
    title: "Shop",
    links: [
      ["/departments", "All departments"],
      ["/deals", "Today's deals"],
      ["/search?sort=new", "New arrivals"],
      ...departments.slice(0, 4).map((department): [string, string] => [`/c/${department.slug}`, department.name]),
    ],
  },
  {
    title: "Your account",
    links: [
      ["/account", "Account"],
      [backendLinks.orders, "Orders"],
      ["/account#saved", "Saved items"],
      ["/cart", "Cart"],
    ],
  },
  {
    title: "Help",
    links: [
      ["/support", "Help center"],
      [backendLinks.orders, "Shipping & tracking"],
      [backendLinks.returns, "Returns & refunds"],
      ["/support#contact", "Contact us"],
    ],
  },
  {
    title: "NED SPEND",
    links: [
      ["/about", "About us"],
      ["/sellers", "Sellers"],
      ["/about#sell", "Sell on NED SPEND"],
      ["/support#policies", "Policies"],
    ],
  },
];

function Newsletter() {
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">("idle");

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const email = new FormData(form).get("email");
    if (typeof email !== "string" || !email) return;
    setStatus("sending");
    try {
      await submitForm("newsletter", { email });
      setStatus("done");
      form.reset();
    } catch {
      setStatus("error");
    }
  };

  return (
    <div className="newsletter rounded-card bg-ploy-accent-primary p-6 text-ploy-text-on-accent-primary md:p-10">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-xl">
          <h2 className="font-heading typography-heading text-3xl md:text-4xl">Get launch updates first</h2>
          <p className="mt-2 text-base text-ploy-text-inverse-secondary md:text-lg">
            Occasional email about new arrivals and price drops. No countdowns, no fake scarcity. Unsubscribe anytime.
          </p>
        </div>
        <form onSubmit={onSubmit} className="flex w-full max-w-lg flex-col gap-2 sm:flex-row">
          <label htmlFor="newsletter-email" className="sr-only">
            Email address
          </label>
          <input
            id="newsletter-email"
            name="email"
            type="email"
            required
            autoComplete="email"
            aria-describedby="newsletter-note"
            placeholder="you@example.com"
            className="h-12 min-h-12 w-full rounded-input border-2 border-transparent bg-ploy-neutral-primary-s0 px-5 text-base text-ploy-text-primary focus:border-ploy-background-inverse sm:flex-1"
          />
          <Button type="submit" variant="navy" size="lg" disabled={status === "sending"}>
            {status === "sending" ? "Signing up" : "Sign up"}
          </Button>
        </form>
      </div>
      <p id="newsletter-note" className="mt-3 text-xs text-ploy-text-inverse-secondary">
        We only use your email for NED SPEND updates.
      </p>
      {status === "done" ? (
        <p role="status" className="mt-3 text-sm font-semibold">
          You're on the list. Thanks for joining.
        </p>
      ) : null}
      {status === "error" ? (
        <p role="alert" className="mt-3 text-sm font-semibold">
          That didn't go through. Please try again.
        </p>
      ) : null}
    </div>
  );
}

/**
 * @ployComponent
 * @ployComponentId site-footer
 * @ployComponentType component
 * @ployComponentDescription NED SPEND footer: blue newsletter band (stores sign-ups through Ploy forms as "newsletter"), then a navy footer with logo, four link columns, prototype disclaimer and copyright. Leaves room for the mobile tab bar.
 * @ployComponentTags layout footer newsletter
 * @ployComponentStatus stable
 */
export function SiteFooter() {
  return (
    <footer className="site-footer mt-20 pb-20 lg:pb-0">
      <Container className="mb-10">
        <Newsletter />
      </Container>
      <div className="bg-ploy-background-inverse text-ploy-text-inverse">
        <Container className="grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-6">
          <div className="lg:col-span-2">
            <Logo tone="dark" />
            <p className="mt-5 max-w-sm text-sm text-ploy-text-inverse-secondary">
              Shop more. Spend less. Supplier-direct finds for home, pet and car first, with tracked delivery and one
              checkout.
            </p>
            <ul className="mt-5 flex flex-col gap-1.5 text-sm font-semibold text-ploy-text-inverse-secondary">
              <li>Secure checkout through the NED SPEND backend</li>
              <li>Availability checked before an order is confirmed</li>
              <li>Returns handled through support</li>
            </ul>
          </div>
          {FOOTER_COLUMNS.map((column) => (
            <nav key={column.title} aria-label={column.title} className="flex flex-col gap-3">
              <h3 className="text-sm font-bold">{column.title}</h3>
              {column.links.map(([href, label]) => (
                <a key={href + label} href={href} className="text-sm text-ploy-text-inverse-secondary hover:text-ploy-text-inverse hover:underline">
                  {label}
                </a>
              ))}
            </nav>
          ))}
        </Container>
        <div className="border-t border-ploy-border-inverse">
          <Container className="flex flex-col gap-2 py-6 text-xs text-ploy-text-inverse-secondary md:flex-row md:items-center md:justify-between">
            <p>© {new Date().getFullYear()} NED SPEND. All rights reserved.</p>
            <p>
              Private prototype. Product images are illustrations; sellers other than NED SPEND Essentials, and their
              products and prices, are demo content.
            </p>
          </Container>
        </div>
      </div>
    </footer>
  );
}
