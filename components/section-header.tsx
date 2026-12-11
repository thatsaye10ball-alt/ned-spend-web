// NED SPEND — section header.
//
// Shopco's ProductListSec pattern (mohammadoftadeh/next-ecommerce-
// shopco): a centered eyebrow, a big display title, a short subline,
// and a pill "View all" button. Used by the homepage sections so
// every shopping section reads the same way. The title is centered
// like Shopco's; the section order on the homepage is unchanged.

import { cn } from "../lib/utils";

export function SectionHeader({
  eyebrow,
  title,
  sub,
  viewAllLabel,
  onViewAll,
  count,
}: {
  eyebrow: string;
  title: string;
  sub?: string;
  viewAllLabel?: string;
  onViewAll?: () => void;
  count?: string;
}) {
  return (
    <div className="text-center">
      <span className="text-[10px] font-extrabold uppercase tracking-[1.4px] text-brand">
        {eyebrow}
      </span>
      <h2 className="my-2 font-display text-[32px] font-extrabold capitalize tracking-[-0.8px] text-ink max-[640px]:text-[26px]">
        {title}
      </h2>
      {sub && <p className="m-0 text-[13px] text-muted">{sub}</p>}
      <div className="mt-3 flex items-center justify-center gap-3">
        {viewAllLabel && onViewAll && (
          <button
            onClick={onViewAll}
            className={cn(
              "inline-block rounded-full border border-black/10 bg-white px-8 py-3",
              "text-sm font-medium text-black transition-all hover:bg-brand hover:text-white hover:border-brand active:scale-[0.98]",
            )}
          >
            {viewAllLabel}
          </button>
        )}
        {count && (
          <span className="rounded-full bg-brand-soft px-3 py-1 text-xs font-bold tabular-nums text-brand">
            {count}
          </span>
        )}
      </div>
    </div>
  );
}
