"use client";
import Link from "next/link";
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto max-w-store px-4 pb-16 pt-10 sm:px-8">
      <span className="text-[10px] font-extrabold uppercase tracking-[1.4px] text-brand">NED SPEND</span>
      <h1 className="my-2 font-display text-[28px] font-extrabold text-ink">Something went wrong</h1>
      <p role="alert" className="max-w-[560px] text-sm leading-relaxed text-muted">This page failed to load. No order was placed and nothing was charged. Try again, or go back to the homepage.</p>
      <p className="mt-4 flex flex-wrap gap-2">
        <button onClick={reset} className="inline-flex h-11 items-center rounded-md bg-brand px-5 text-sm font-bold text-white hover:bg-brand-deep">Try again</button>
        <Link href="/" className="inline-flex h-11 items-center rounded-md border border-brand-line bg-white px-5 text-sm font-bold text-brand-deep no-underline hover:border-brand">Homepage</Link>
      </p>
    </main>
  );
}
