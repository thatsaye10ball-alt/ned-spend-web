// NED SPEND — shared inventory / sync status badges.
//
// One mapping from inventory status to Badge variant, used by the
// homepage cards, category cards, product detail, and the supplier
// dashboard, so a status always looks the same everywhere. Colours
// are semantic (green available, amber low/checking, red out of stock)
// and match the locked palette.

import { Badge, type BadgeProps } from "./badge";
import type { InventoryStatus, InventoryStatusInfo, SyncState } from "../../lib/catalog";

export const stockBadgeVariant: Record<
  InventoryStatus,
  NonNullable<BadgeProps["variant"]>
> = {
  available: "success",
  low_stock: "warning",
  checking: "checking",
  out_of_stock: "destructive",
};

export function StockBadge({
  info,
  className,
}: {
  info: InventoryStatusInfo;
  className?: string;
}) {
  return (
    <Badge
      variant={stockBadgeVariant[info.status]}
      title={info.detail}
      className={className}
    >
      {info.label}
    </Badge>
  );
}

// Supplier feed sync state: ok is green, anything else is amber
// ("needs attention") — a stale or errored feed is never trusted.
export const syncBadgeVariant: Record<
  SyncState,
  NonNullable<BadgeProps["variant"]>
> = {
  ok: "success",
  stale: "checking",
  error: "checking",
  never: "checking",
};

export function SyncBadge({
  state,
  label,
  className,
}: {
  state: SyncState;
  label: string;
  className?: string;
}) {
  return (
    <Badge variant={syncBadgeVariant[state]} className={className}>
      {label}
    </Badge>
  );
}
