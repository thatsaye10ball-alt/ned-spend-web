// NED SPEND — supplier outreach log + learning scorecard.
// SERVER/ADMIN ONLY (imported by the admin page and tests only).
//
// Rules from the owner (2026-12-11):
//   * Never the same supplier twice in one batch — every batch is a
//     numbered, ordered list and each supplier appears at most once
//     per batch. A follow-up is a NEW batch, never a repeat send.
//   * Log every send in order so the queue stays organized.
//   * Always learning: every reply/answer updates the scorecard, and
//     the recommendation re-ranks with reasons. The system NEVER
//     auto-sends and NEVER auto-buys — it recommends, the owner decides.

export type AnswerState = "confirmed" | "pending" | "denied" | "unknown";
export type ReplyStatus =
  | "sent_no_reply"
  | "reply_received"
  | "reply_needs_answer"
  | "sending_pending_report"
  | "queued_not_sent"
  | "skipped";
export type OutreachOutcome =
  | "awaiting_reply"
  | "in_conversation"
  | "permission_confirmed"
  | "blocked"
  | "rejected"
  | "approved_supplier";

export interface OutreachLogEntry {
  /** Global numbered order across all batches (1, 2, 3, …). */
  seq: number;
  /** Batch number. A supplier may appear once per batch, never twice. */
  batch: number;
  supplier: string;
  channel: string;
  accountId?: string;
  /** ISO date sent; null until the send is confirmed. */
  sentDate: string | null;
  logoSignature: "attached" | "text" | "none" | "unknown";
  confirmation?: string;
  replyStatus: ReplyStatus;
  answers: { permission: AnswerState; photo: AnswerState; feed: AnswerState };
  nextFollowUp: string;
  outcome: OutreachOutcome;
  notes: string;
}

/** Seeded from the real 2026-12-11 sends. Batch 1 = initial outreach;
 *  batch 2 = professional follow-ups with logo signature + account IDs,
 *  all five confirmed sent 2026-12-11 in the order below. Business
 *  details only in these entries. */
export const OUTREACH_LOG: OutreachLogEntry[] = [
  { seq: 1, batch: 1, supplier: "CJdropshipping", channel: "Help Center chat", accountId: "CJ6163960", sentDate: "2026-12-11", logoSignature: "none", confirmation: "Chat showed Connecting…; no reply seen", replyStatus: "sent_no_reply", answers: { permission: "pending", photo: "pending", feed: "pending" }, nextFollowUp: "Batch 2 follow-up, then wait for written permission/API answer", outcome: "awaiting_reply", notes: "Best margins (US warehouse); photo/resale permission unconfirmed blocks publish." },
  { seq: 2, batch: 1, supplier: "Printful", channel: "Contact form (printful.com/contacts)", sentDate: "2026-12-11", logoSignature: "none", confirmation: "Confirmation received", replyStatus: "sent_no_reply", answers: { permission: "pending", photo: "pending", feed: "confirmed" }, nextFollowUp: "Batch 2 follow-up; API token only when owner approves creating one", outcome: "awaiting_reply", notes: "Free account Nedspend689@gmail.com; full REST API exists, no token created." },
  { seq: 3, batch: 1, supplier: "Wholesale2B", channel: "Support ticket", accountId: "Member 571220", sentDate: "2026-12-11", logoSignature: "none", confirmation: "Ticket #625369", replyStatus: "reply_needs_answer", answers: { permission: "pending", photo: "pending", feed: "pending" }, nextFollowUp: "Batch 2 follow-up on Ticket #625369 with Member ID", outcome: "in_conversation", notes: "Reply notification seen 2026-12-11; terms limit image use to products ordered through them. Feed is a paid data plan." },
  { seq: 4, batch: 1, supplier: "TopDawg", channel: "Support chat", accountId: "Retailer ID 87089", sentDate: "2026-12-11", logoSignature: "none", confirmation: "AI reply confirmed dropshipping + custom API/CSV exist", replyStatus: "reply_received", answers: { permission: "confirmed", photo: "confirmed", feed: "pending" }, nextFollowUp: "Batch 2 follow-up; verify per-product shipping + which paid tier a custom store needs", outcome: "in_conversation", notes: "Terms permit retailer image/content use (MAP applies); CSV/API on paid tiers." },
  { seq: 5, batch: 1, supplier: "Doba", channel: "Contact form (doba.com/contact-us)", accountId: "Retailer ID 10886691", sentDate: "2026-12-11", logoSignature: "none", confirmation: "Submitted Successfully; Ellen (Doba Support) replied asking for Retailer ID", replyStatus: "reply_needs_answer", answers: { permission: "confirmed", photo: "confirmed", feed: "pending" }, nextFollowUp: "Batch 2 reply with Retailer ID 10886691 + account email", outcome: "in_conversation", notes: "Terms allow image/description resale use with channel restrictions; wholesale mostly hidden on free tier." },
  { seq: 6, batch: 2, supplier: "Doba", channel: "Contact form (doba.com/contact-us)", accountId: "Retailer ID 10886691", sentDate: "2026-12-11", logoSignature: "text", confirmation: "11:18 AM PST — Submitted Successfully; no ticket number shown", replyStatus: "sent_no_reply", answers: { permission: "confirmed", photo: "confirmed", feed: "pending" }, nextFollowUp: "Wait for reply; follow up 2026-12-18 if no reply", outcome: "in_conversation", notes: "Follow-up addressed to Doba Support with Retailer ID + business email + text logo signature (form has no attachment field)." },
  { seq: 7, batch: 2, supplier: "Printful", channel: "Contact form (printful.com/contacts)", sentDate: "2026-12-11", logoSignature: "text", confirmation: "12:31 PM PST — Thank you; message received; no ticket number shown", replyStatus: "sent_no_reply", answers: { permission: "pending", photo: "pending", feed: "confirmed" }, nextFollowUp: "Wait for reply; follow up 2026-12-18 if no reply", outcome: "awaiting_reply", notes: "Follow-up from business email asking custom-store API token process, logo merch, shipping/returns; text logo signature." },
  { seq: 8, batch: 2, supplier: "Wholesale2B", channel: "Support ticket reply", accountId: "Member 571220 · Ticket #625369", sentDate: "2026-12-11", logoSignature: "text", confirmation: "12:39 PM PST — reply posted in Ticket #625369 thread", replyStatus: "sent_no_reply", answers: { permission: "pending", photo: "pending", feed: "pending" }, nextFollowUp: "Wait for reply; follow up 2026-12-18 if no reply", outcome: "in_conversation", notes: "Follow-up inside existing ticket with Member/Ticket IDs + text logo signature; no second message sent." },
  { seq: 9, batch: 2, supplier: "CJdropshipping", channel: "Email to support@cjdropshipping.com", accountId: "CJ6163960", sentDate: "2026-12-11", logoSignature: "attached", confirmation: "12:47 PM PST — Gmail Message sent; no ticket number yet", replyStatus: "sent_no_reply", answers: { permission: "pending", photo: "pending", feed: "pending" }, nextFollowUp: "Wait for reply; follow up 2026-12-18 if no reply", outcome: "awaiting_reply", notes: "Follow-up email with account ID + logo attached asking written photo/resale permission, custom-website API/Excel flow, US shipping/tracking/returns." },
  { seq: 10, batch: 2, supplier: "TopDawg", channel: "Email reply to support@topdawg.com", accountId: "Retailer ID 87089", sentDate: "2026-12-11", logoSignature: "attached", confirmation: "12:47 PM PST — Gmail Message sent in existing support thread; no ticket number shown", replyStatus: "sent_no_reply", answers: { permission: "confirmed", photo: "confirmed", feed: "pending" }, nextFollowUp: "Wait for reply; follow up 2026-12-18 if no reply", outcome: "in_conversation", notes: "Follow-up email with Retailer ID + logo attached." },
];

const norm = (s: string) => s.trim().toLowerCase();

/** Duplicate-send guard: a supplier may be sent to at most once per
 *  batch. Returns every violation found (empty = clean log). */
export function validateOutreachLog(log: OutreachLogEntry[]): string[] {
  const errors: string[] = [];
  const seenSeq = new Set<number>();
  const seenBatchSupplier = new Set<string>();
  let lastSeq = 0;
  for (const e of log) {
    if (seenSeq.has(e.seq)) errors.push(`duplicate seq ${e.seq}`);
    seenSeq.add(e.seq);
    if (e.seq <= lastSeq) errors.push(`seq ${e.seq} out of order`);
    lastSeq = e.seq;
    const key = `${e.batch}|${norm(e.supplier)}`;
    if (seenBatchSupplier.has(key)) {
      errors.push(`duplicate send: ${e.supplier} appears twice in batch ${e.batch}`);
    }
    seenBatchSupplier.add(key);
  }
  return errors;
}

/** May we send to this supplier in this batch? False if already logged
 *  in that batch — the follow-up must wait for the next batch. */
export function canSendToSupplier(
  log: OutreachLogEntry[],
  supplier: string,
  batch: number,
): boolean {
  return !log.some((e) => e.batch === batch && norm(e.supplier) === norm(supplier));
}

export function nextBatchNumber(log: OutreachLogEntry[]): number {
  return log.reduce((m, e) => Math.max(m, e.batch), 0) + 1;
}

// ---- Learning scorecard -------------------------------------------------
// Signals are 0–5, or null when not yet measured. Unknown signals are
// excluded and the score renormalizes over what is known; confidence
// reports how much of the weight is actually measured, so a high score
// on thin evidence never looks like a sure thing.

export interface SupplierSignals {
  supplier: string;
  replySpeed: number | null;
  permissionClarity: number | null;
  feedAccess: number | null;
  shipping: number | null;
  margin: number | null;
  returns: number | null;
  evidence: string;
}

export const SIGNAL_WEIGHTS = {
  replySpeed: 15,
  permissionClarity: 20,
  feedAccess: 20,
  shipping: 15,
  margin: 20,
  returns: 10,
} as const;

/** Seeded from 2026-12-11 audits + batch 1 replies. Update a signal only
 *  from a real reply, quote, feed test, sample, or order — never guess. */
export const SUPPLIER_SIGNALS: SupplierSignals[] = [
  { supplier: "CJdropshipping", replySpeed: 1, permissionClarity: 1, feedAccess: 2, shipping: 4, margin: 5, returns: 2, evidence: "No reply seen yet; US-warehouse margins ~48–68%; API unconfirmed, Excel import only; returns to China warehouse." },
  { supplier: "Printful", replySpeed: 2, permissionClarity: 2, feedAccess: 5, shipping: 3, margin: 3, returns: 3, evidence: "Contact confirmation received; free full REST API; merch margins thinner; defect-only returns." },
  { supplier: "Wholesale2B", replySpeed: 5, permissionClarity: 3, feedAccess: 2, shipping: 4, margin: 3, returns: 2, evidence: "Ticket #625369 answered same day; image use limited to ordered products; feed = $99.99/mo data plan; exact shipping locked." },
  { supplier: "TopDawg", replySpeed: 4, permissionClarity: 4, feedAccess: 2, shipping: 4, margin: 2, returns: 3, evidence: "Support confirmed dropshipping; terms permit image/resale use; CSV/API paid tiers; margins thin at MSRP." },
  { supplier: "Doba", replySpeed: 5, permissionClarity: 4, feedAccess: 2, shipping: 3, margin: null, returns: 2, evidence: "Ellen replied same day asking Retailer ID; terms allow resale use; wholesale hidden on free tier so margin unmeasured; CSV/API paid tiers." },
  { supplier: "Alibaba", replySpeed: null, permissionClarity: null, feedAccess: null, shipping: null, margin: null, returns: null, evidence: "Sign-in/support pending; no candidates delivered yet — nothing measured." },
];

export interface SupplierLearningScore {
  supplier: string;
  /** 0–100 over measured signals; null when nothing measured. */
  score: number | null;
  /** % of total weight backed by measured signals. */
  confidence: number;
  strengths: string[];
  blockers: string[];
}

const SIGNAL_LABELS: Record<keyof typeof SIGNAL_WEIGHTS, string> = {
  replySpeed: "reply speed",
  permissionClarity: "permission clarity",
  feedAccess: "feed/API access",
  shipping: "shipping",
  margin: "margin",
  returns: "returns",
};

export function scoreSupplierLearning(
  signals: SupplierSignals,
  log: OutreachLogEntry[] = OUTREACH_LOG,
): SupplierLearningScore {
  let weighted = 0;
  let knownWeight = 0;
  const strengths: string[] = [];
  for (const key of Object.keys(SIGNAL_WEIGHTS) as (keyof typeof SIGNAL_WEIGHTS)[]) {
    const v = signals[key];
    if (v === null) continue;
    const clamped = Math.max(0, Math.min(5, v));
    weighted += (clamped / 5) * SIGNAL_WEIGHTS[key];
    knownWeight += SIGNAL_WEIGHTS[key];
    if (clamped >= 4) strengths.push(SIGNAL_LABELS[key]);
  }
  const latest = [...log].reverse().find((e) => norm(e.supplier) === norm(signals.supplier));
  const blockers: string[] = [];
  if (latest) {
    if (latest.answers.permission !== "confirmed") blockers.push(`resale permission ${latest.answers.permission} — cannot publish`);
    if (latest.answers.photo !== "confirmed") blockers.push(`photo permission ${latest.answers.photo} — cannot publish`);
    if (latest.answers.feed !== "confirmed") blockers.push(`feed/API ${latest.answers.feed} — no automated sync yet`);
    if (latest.outcome === "blocked" || latest.outcome === "rejected") blockers.push(`outcome: ${latest.outcome}`);
  } else {
    blockers.push("no outreach logged yet");
  }
  return {
    supplier: signals.supplier,
    score: knownWeight === 0 ? null : Math.round((weighted / knownWeight) * 100),
    confidence: knownWeight,
    strengths,
    blockers,
  };
}

export interface SupplierRecommendation {
  ranked: SupplierLearningScore[];
  /** Highest score overall — may still be blocked from publishing. */
  bestPotential: SupplierLearningScore | null;
  /** Highest score with permission + photo confirmed. */
  bestPublishablePath: SupplierLearningScore | null;
  decision: string;
  /** Hard rule: the system recommends only. */
  autoSend: false;
  autoBuy: false;
}

export function recommendSupplier(
  signals: SupplierSignals[] = SUPPLIER_SIGNALS,
  log: OutreachLogEntry[] = OUTREACH_LOG,
): SupplierRecommendation {
  const ranked = signals
    .map((s) => scoreSupplierLearning(s, log))
    .sort((a, b) => (b.score ?? -1) - (a.score ?? -1) || b.confidence - a.confidence);
  const bestPotential = ranked.find((r) => r.score !== null) ?? null;
  const publishable = ranked.filter(
    (r) => !r.blockers.some((b) => b.includes("cannot publish")),
  );
  const bestPublishablePath = publishable.find((r) => r.score !== null) ?? null;
  const decision = bestPotential
    ? `Pursue ${bestPotential.supplier} first (score ${bestPotential.score}, ${bestPotential.confidence}% measured${bestPotential.strengths.length ? `; strengths: ${bestPotential.strengths.join(", ")}` : ""}).` +
      (bestPublishablePath && bestPublishablePath.supplier !== bestPotential.supplier
        ? ` Fastest publishable path today is ${bestPublishablePath.supplier} (permission + photo confirmed, score ${bestPublishablePath.score}).`
        : "") +
      (bestPotential.blockers.length ? ` Blockers before publishing: ${bestPotential.blockers.join("; ")}.` : "") +
      " Recommendation only — owner approves every send, sample, and purchase."
    : "Nothing measured yet — log outreach replies before ranking suppliers.";
  return { ranked, bestPotential, bestPublishablePath, decision, autoSend: false, autoBuy: false };
}
