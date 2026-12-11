// NED SPEND — section header.
//
// Real-retail pattern (reference template + Temu/Amazon density):
// left-aligned bold title with a short subline, count pill, and a
// "View all ›" link on the right. No centered marketing headers.

import { ChevronRight } from "lucide-react";

export function SectionHeader({
  eyebrow,
  title,
  sub,
  viewAllLabel,
  onViewAll,
  count,
  accent,
}: {
  eyebrow?: string;
  title: string;
  sub?: string;
  viewAllLabel?: string;
  onViewAll?: () => void;
  count?: string;
  /** Optional leading icon node (e.g. lightning for deals). */
  accent?: React.ReactNode;
}) {
  return (
    <div className="flex items-end justify-between gap-3">
      <div className="min-w-0">
        <h2 className="m-0 flex items-center gap-1.5 font-display text-[20px] font-extrabold tracking-[-0.3px] text-ink max-[640px]:text-[17px]">
          {accent}
          {title}
          {count && (
            <span className="ml-1 rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-bold tabular-nums text-brand-deep">
              {count}
            </span>
          )}
        </h2>
        {sub && <p className="m-0 mt-0.5 truncate text-[12px] text-muted max-[640px]:whitespace-normal">{sub}</p>}
        {eyebrow && eyebrow !== title && <span className="sr-only">{eyebrow}</span>}
      </div>
      {viewAllLabel && onViewAll && (
        <button
          onClick={onViewAll}
          className="flex shrink-0 items-center gap-0.5 border-0 bg-transparent p-1 text-[12px] font-bold text-brand-deep transition-colors hover:text-brand hover:underline active:scale-[0.97]"
        >
          {viewAllLabel} <ChevronRight size={14} />
        </button>
      )}
    </div>
  );
}
