// NED SPEND — return-request form (client component).
//
// Files a return request for one order. The honest path first: when
// Supabase is configured and the returns table exists (migration 0007
// applied), the request is inserted with status 'pending_review' —
// RLS lets a customer insert only their own order's request, and the
// status is forced to pending_review. No refund is executed anywhere;
// an admin reviews it later.
//
// When the table is not live yet (migration 0007 unapplied) or the
// shopper is not signed in, the request is saved as a clearly-marked
// LOCAL DRAFT in this browser (localStorage "ned-spend-return-drafts")
// and the page says so: a draft is NOT a filed return, and it will
// need to be re-filed once returns are live.
//
// Styling: Tailwind utilities + shared ui components (Input, Select,
// Button, PageShell notes). No behaviour changed.

"use client";

import { useState } from "react";
// Cookie-based browser client: same session as Google/email sign-in,
// so a signed-in shopper is recognised here too.
import {
  supabaseBrowser as supabase,
  isSupabaseConfigured,
} from "../../../lib/supabase-browser";
import {
  RETURN_REASONS,
  RETURN_DRAFTS_KEY,
  buildReturnDraft,
  validateReturnRequest,
} from "../../../lib/returns";
import { Button } from "../../../components/ui/button";
import { Input } from "../../../components/ui/input";
import { Select } from "../../../components/ui/select";
import {
  PageNote,
  FlagNote,
  InfoNote,
  SeedBanner,
  Field,
  FormGrid,
} from "../../../components/ui/page-shell";

export default function ReturnRequestForm({
  orderId,
  orderNumber,
  signedIn,
}: {
  orderId: string;
  orderNumber: string;
  signedIn: boolean;
}) {
  const [reason, setReason] = useState("");
  const [detail, setDetail] = useState("");
  const [problems, setProblems] = useState<string[]>([]);
  const [result, setResult] = useState<
    | { kind: "filed" }
    | { kind: "draft"; why: string }
    | null
  >(null);
  const [busy, setBusy] = useState(false);

  const saveLocalDraft = (why: string) => {
    try {
      const raw = localStorage.getItem(RETURN_DRAFTS_KEY);
      const drafts = raw ? (JSON.parse(raw) as unknown[]) : [];
      drafts.push(
        buildReturnDraft({
          orderId,
          reason,
          reasonDetail: detail,
        }),
      );
      localStorage.setItem(RETURN_DRAFTS_KEY, JSON.stringify(drafts));
    } catch {
      // Storage blocked: the draft cannot be kept — say so below.
      setResult({
        kind: "draft",
        why: `${why} This browser could not store the draft either, so nothing was saved — please keep a note of it and re-file once returns are live.`,
      });
      return;
    }
    setResult({ kind: "draft", why });
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setResult(null);
    const problems = validateReturnRequest({
      orderId,
      reason,
      reasonDetail: detail,
    });
    setProblems(problems);
    if (problems.length > 0) return;

    if (!isSupabaseConfigured || !supabase || !signedIn) {
      saveLocalDraft(
        "You are not signed in, or Supabase is not configured in this build, so this request cannot be filed right now.",
      );
      return;
    }

    setBusy(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setBusy(false);
      saveLocalDraft("You are not signed in, so this request cannot be filed right now.");
      return;
    }
    const { error } = await supabase.from("returns").insert({
      order_id: orderId,
      customer_user_id: user.id,
      reason,
      reason_detail: detail.trim() || null,
      status: "pending_review",
    });
    setBusy(false);
    if (error) {
      // Most likely cause today: migration 0007 has not been applied,
      // so the returns table does not exist yet. Fall back to a local
      // draft and name the cause instead of failing silently.
      saveLocalDraft(
        `This request could not be filed (${error.message}). It has been saved as a local draft on this device instead.`,
      );
      return;
    }
    setResult({ kind: "filed" });
    setReason("");
    setDetail("");
  };

  return (
    <section>
      <h3 className="my-4 font-display text-base font-extrabold text-[#142a4c]">Request a return</h3>
      <PageNote>
        Tell us what arrived and what was wrong. Every request is
        reviewed by a person — nothing is refunded automatically. Your
        request stays <b>pending review</b> until it is approved and a
        refund is issued to your original payment method.
      </PageNote>
      {result?.kind === "filed" && (
        <InfoNote>
          <span role="status">
            Return request filed for order {orderNumber} — status pending
            review. You will hear back once it has been reviewed. No refund
            has been issued yet.
          </span>
        </InfoNote>
      )}
      {result?.kind === "draft" && (
        <SeedBanner>
          <span role="status">
            <b>Saved as a draft on this device — not filed yet.</b>{" "}
            {result.why} The draft is kept only in this browser, so
            please submit it again once return requests are live.
          </span>
        </SeedBanner>
      )}
      <form onSubmit={submit}>
        <FormGrid>
          <Field label="Reason for return">
            <Select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              required
            >
              <option value="">Choose a reason…</option>
              {RETURN_REASONS.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Details (optional)">
            <Input
              value={detail}
              onChange={(e) => setDetail(e.target.value)}
              placeholder="What arrived, and what was wrong with it…"
              maxLength={1000}
            />
          </Field>
          <div className="sm:col-span-2">
            <Button type="submit" disabled={busy}>
              {busy ? "Submitting…" : "Request return"}
            </Button>
          </div>
        </FormGrid>
      </form>
      {problems.length > 0 && (
        <FlagNote>⚠ {problems.join(" ")}</FlagNote>
      )}
    </section>
  );
}
