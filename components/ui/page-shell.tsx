// NED SPEND — shared page shell + note styles for the inner pages
// (checkout, seller, supplier, admin, orders, account, category,
// product detail).
//
// Replaces the bespoke .admin-wrap / .eyebrow / .admin-note /
// .admin-flag / .section-note / .seed-banner classes with the same
// look in Tailwind utilities: max-width 1240px container, brand-blue
// eyebrow, 28px display heading, muted notes, amber flags, blue info
// notes, amber seed banners.

import Link from "next/link";
import { BrandLogo } from "../brand-logo";

export function PageShell({
  backHref,
  backLabel,
  eyebrow,
  title,
  titleAsH1,
  children,
}: {
  backHref?: string;
  backLabel?: string;
  eyebrow?: string;
  title?: string;
  titleAsH1?: boolean;
  children: React.ReactNode;
}) {
  const Heading = titleAsH1 ? "h1" : "h2";
  return (
    <main className="mx-auto max-w-store px-4 pb-16 pt-5 sm:px-8">
      {/* Clean wordmark top-left on every inner page (checkout, sign-in,
          seller, supplier, admin, account, orders) — same lockup as
          the storefront header. */}
      <div className="mb-6 flex items-center justify-between gap-4 border-b border-brand-line pb-4">
        <BrandLogo variant="compact" />
        {backHref && (
          <Link
            href={backHref}
            className="shrink-0 rounded-full border border-brand-line bg-white px-3.5 py-2 text-xs font-bold text-brand no-underline transition-colors hover:border-[#8ab3f5] hover:bg-brand-pale"
          >
            {backLabel ?? "← Back to storefront"}
          </Link>
        )}
      </div>
      {eyebrow && (
        <span className="text-[10px] font-extrabold uppercase tracking-[1.4px] text-brand">
          {eyebrow}
        </span>
      )}
      {title && (
        <Heading className="my-2 font-display text-[28px] font-extrabold tracking-[-0.8px] text-ink">
          {title}
        </Heading>
      )}
      {children}
    </main>
  );
}

// Muted explanatory paragraph (was .admin-note).
export function PageNote({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-xs leading-relaxed text-muted">{children}</p>
  );
}

// Amber warning line (was .admin-flag).
export function FlagNote({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-1 text-xs leading-relaxed text-[#b3541e]">
      {children}
    </p>
  );
}

// Blue info panel (was .section-note).
export function InfoNote({ children }: { children: React.ReactNode }) {
  return (
    <p className="my-4 rounded-lg border border-[#dbe7fb] bg-brand-pale px-3 py-2 text-xs leading-relaxed text-muted">
      {children}
    </p>
  );
}

// Amber "seed data" banner (was .seed-banner).
export function SeedBanner({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-3.5 rounded-lg border border-[#f5d98a] bg-[#fff8e6] px-3.5 py-2.5 text-xs leading-relaxed text-[#7a5b12]">
      {children}
    </p>
  );
}

// Two-column form grid (was .form-grid), collapsing to one column on mobile.
export function FormGrid({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`my-3.5 grid max-w-[720px] grid-cols-1 gap-3.5 sm:grid-cols-2 ${className ?? ""}`}
    >
      {children}
    </div>
  );
}

// Form label (was .form-field): bold small label, control underneath.
export function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1.5 text-xs font-bold text-[#263d5c]">
      {label}
      {children}
    </label>
  );
}
