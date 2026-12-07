// NED SPEND — return-request helpers (pure functions, no network).
//
// A return request is a row in the returns table (migration 0007) with
// status 'pending_review'. No refund is executed anywhere — an admin
// reviews the request and only then issues a real Stripe refund
// (milestone 9). Until migration 0007 is applied, the returns table
// does not exist in the live database, so a request cannot be filed:
// the order page then saves it as a clearly-marked LOCAL DRAFT in the
// browser (localStorage "ned-spend-return-drafts") and says so on the
// page — a draft is not a filed return.
//
// These helpers validate the request and shape the draft. The actual
// insert lives in the order page's client component.

export const RETURN_REASONS = [
  { value: "damaged", label: "Arrived damaged" },
  { value: "defective", label: "Defective / doesn't work" },
  { value: "wrong_item", label: "Wrong item sent" },
  { value: "not_as_described", label: "Not as described" },
  { value: "changed_mind", label: "Changed my mind" },
  { value: "other", label: "Other" },
] as const;

export type ReturnReason = (typeof RETURN_REASONS)[number]["value"];

export interface ReturnRequestInput {
  orderId: string;
  orderItemId?: string | null;
  reason: string;
  reasonDetail: string;
}

export interface ReturnDraft extends ReturnRequestInput {
  /** Always 'pending_review' — drafts are never approved/refunded. */
  status: "pending_review";
  /** True when this was saved locally because the returns table is not live yet. */
  localDraft: true;
  savedAt: string;
}

/** Validate a return request. Returns the problems, empty when valid. */
export function validateReturnRequest(input: ReturnRequestInput): string[] {
  const problems: string[] = [];
  if (!input.orderId.trim()) problems.push("Order is missing.");
  if (
    !RETURN_REASONS.some((r) => r.value === input.reason)
  ) {
    problems.push("Pick a reason for the return.");
  }
  if (input.reason === "other" && input.reasonDetail.trim().length < 10) {
    problems.push("For “Other”, describe the problem in at least 10 characters.");
  }
  if (input.reasonDetail.trim().length > 1000) {
    problems.push("Details must be under 1,000 characters.");
  }
  return problems;
}

export function buildReturnDraft(input: ReturnRequestInput): ReturnDraft {
  return {
    orderId: input.orderId,
    orderItemId: input.orderItemId ?? null,
    reason: input.reason,
    reasonDetail: input.reasonDetail.trim(),
    status: "pending_review",
    localDraft: true,
    savedAt: new Date().toISOString(),
  };
}

export const RETURN_DRAFTS_KEY = "ned-spend-return-drafts";
