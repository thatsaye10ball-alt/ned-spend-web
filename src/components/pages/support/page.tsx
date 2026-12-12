import { useState, type FormEvent } from "react";
import { ChevronDown, FileText, Mail, PackageCheck, RotateCcw, type LucideIcon } from "lucide-react";
import { submitForm } from "@/lib/ploy-forms/submit-form";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { StoreShell } from "@/components/layout/store-shell";
import { backendLinks } from "@/lib/backend";
import { Breadcrumbs } from "@/components/commerce/breadcrumbs";

const TOPICS: { icon: LucideIcon; title: string; href: string }[] = [
  { icon: PackageCheck, title: "Shipping and tracking", href: backendLinks.orders },
  { icon: RotateCcw, title: "Returns and refunds", href: backendLinks.returns },
  { icon: Mail, title: "Contact us", href: "#contact" },
  { icon: FileText, title: "Policies", href: "#policies" },
];

interface Faq {
  question: string;
  answer: string;
}

const SHIPPING: Faq[] = [
  { question: "Who ships my order?", answer: "Approved suppliers pack and ship straight to your door. Items from different sellers can arrive in separate parcels." },
  { question: "Where do I find tracking?", answer: "Tracking updates show in your account under Orders as soon as a supplier hands the parcel to the carrier." },
  { question: "How long will it take?", answer: "Delivery options and timing show at checkout once the supplier confirms stock. We don't promise dates we can't keep." },
  { question: "What does \"Availability checking\" mean?", answer: "Stock has not been confirmed yet. We check with the supplier before an order is confirmed, so you are not charged for something that cannot ship." },
  { question: "Is checkout secure?", answer: "Checkout runs through the NED SPEND backend. Order and tracking details stay with your order in the backend." },
];

const RETURNS: Faq[] = [
  { question: "How do I start a return?", answer: "Open the order in your account and choose the item to return, or message support below with your order details. Every request is reviewed fairly." },
  { question: "When do I get my money back?", answer: "Refunds go back to your original payment method once the return is approved." },
];

const inputClass =
  "h-12 w-full rounded-input border border-ploy-input-border bg-ploy-neutral-primary-s0 px-5 text-base text-ploy-text-primary placeholder:text-ploy-text-secondary";

function FaqList({ items }: { items: Faq[] }) {
  return (
    <div className="mt-6 flex flex-col gap-3">
      {items.map((item) => (
        <details key={item.question} className="group rounded-card bg-ploy-neutral-primary-s2 p-5 open:bg-ploy-accent-primary-50">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 rounded-lg text-lg font-bold marker:hidden [&::-webkit-details-marker]:hidden">
            {item.question}
            <ChevronDown className="size-5 shrink-0 text-ploy-accent-primary transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          <p className="mt-2 text-ploy-text-secondary">{item.answer}</p>
        </details>
      ))}
    </div>
  );
}

/**
 * @ployComponent
 * @ployComponentId support-page
 * @ployComponentType page
 * @ployComponentDescription Help center at /support: topic shortcuts, #shipping and #returns question lists (native details elements), a #contact form (Ploy form "support") and #policies notes. Makes no delivery-date promises.
 * @ployComponentTags page support form
 * @ployComponentStatus stable
 */
export function SupportPage() {
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries()) as Record<string, string>;
    setStatus("sending");
    try {
      await submitForm("support", data);
      setStatus("sent");
      form.reset();
    } catch {
      setStatus("error");
    }
  }

  return (
    <StoreShell>
      <Container className="support-page py-8 md:py-10">
        <Breadcrumbs items={[{ label: "Help center" }]} />
        <header className="mt-5 rounded-card bg-ploy-accent-primary p-7 text-ploy-text-on-accent-primary md:p-12">
          <h1 className="font-heading typography-heading text-4xl md:text-6xl">How can we help?</h1>
          <p className="mt-3 max-w-xl text-lg">
            Answers on tracked delivery, availability, secure checkout and returns, or send us a message.
          </p>
          <nav aria-label="Help topics" className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4">
            {TOPICS.map(({ icon: Icon, title, href }) => (
              <a
                key={title}
                href={href}
                className="flex items-center gap-3 rounded-card bg-ploy-neutral-primary-s0 p-4 font-bold text-ploy-text-primary transition-colors hover:bg-ploy-accent-primary-50"
              >
                <Icon className="size-5 shrink-0 text-ploy-accent-primary" aria-hidden="true" />
                {title}
              </a>
            ))}
          </nav>
        </header>

        <div className="mt-16 grid gap-16 lg:grid-cols-2 lg:gap-10">
          <section id="shipping" className="scroll-mt-36">
            <h2 className="font-heading typography-heading text-3xl md:text-4xl">Shipping and tracking</h2>
            <FaqList items={SHIPPING} />
          </section>
          <section id="returns" className="scroll-mt-36">
            <h2 className="font-heading typography-heading text-3xl md:text-4xl">Returns and refunds</h2>
            <FaqList items={RETURNS} />
          </section>
        </div>

        <section id="contact" className="mt-16 grid scroll-mt-36 gap-8 rounded-card bg-ploy-neutral-primary-s2 p-6 md:p-12 lg:grid-cols-2">
          <div>
            <h2 className="font-heading typography-heading text-3xl md:text-4xl">Contact us</h2>
            <p className="mt-3 text-lg text-ploy-text-secondary">
              Tell us what's going on and we'll reply by email. For a return, include your order details.
            </p>
          </div>
          <form onSubmit={onSubmit} className="flex flex-col gap-3">
            <label className="flex flex-col gap-1.5 text-sm font-semibold">
              Name
              <input name="name" required autoComplete="name" className={inputClass} />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-semibold">
              Email
              <input name="email" type="email" required autoComplete="email" className={inputClass} />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-semibold">
              Topic
              <select name="topic" className={inputClass}>
                <option>Shipping and tracking</option>
                <option>Returns and refunds</option>
                <option>Selling on NED SPEND</option>
                <option>Something else</option>
              </select>
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-semibold">
              Message
              <textarea
                name="message"
                required
                rows={4}
                className="w-full rounded-xl border border-ploy-input-border bg-ploy-neutral-primary-s0 px-5 py-3 text-base text-ploy-text-primary placeholder:text-ploy-text-secondary"
              />
            </label>
            <Button type="submit" size="lg" disabled={status === "sending"} className="mt-2 self-start">
              {status === "sending" ? "Sending" : "Send message"}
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

        <section id="policies" className="mt-16 scroll-mt-36">
          <h2 className="font-heading typography-heading text-3xl md:text-4xl">Policies</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {[
              { title: "Privacy policy", body: "The full privacy policy will be published before the store opens." },
              { title: "Terms of service", body: "Terms for shoppers and sellers will be published before the store opens." },
              { title: "Returns and refunds", body: "Returns are reviewed fairly. Full terms will be published before the store opens." },
            ].map((policy) => (
              <article key={policy.title} className="rounded-card border border-ploy-border-primary p-6">
                <h3 className="text-lg font-bold">{policy.title}</h3>
                <p className="mt-2 text-sm text-ploy-text-secondary">{policy.body}</p>
              </article>
            ))}
          </div>
        </section>
      </Container>
    </StoreShell>
  );
}
