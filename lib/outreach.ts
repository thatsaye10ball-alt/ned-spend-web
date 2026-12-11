// NED SPEND — professional supplier outreach template + mass-send queue.
// NOTHING here sends email. The queue is prepared work: each entry is
// queued_not_sent until the owner approves sending (website first, then
// mass professional outreach). Sending, when approved, goes one by one
// with the owner's go-ahead — never bulk-spam from a personal Gmail.

export const OUTREACH_SENDING_ENABLED = false;

export interface OutreachTarget {
  supplier: string;
  channel: string;
  status: "contacted_reply_pending" | "reply_received_needs_answer" | "queued_not_sent" | "skipped";
  accountRef?: string;
  nextStep: string;
}

export const OUTREACH_QUEUE: OutreachTarget[] = [
  { supplier: "CJdropshipping", channel: "Help Center chat / support", status: "contacted_reply_pending", accountRef: "CJ6163960", nextStep: "Confirm photo/resale permission + custom-website API in writing" },
  { supplier: "Printful", channel: "Contact form", status: "contacted_reply_pending", nextStep: "Confirm API token + mockup/photo use for NED SPEND merch" },
  { supplier: "Wholesale2B", channel: "Support ticket", status: "reply_received_needs_answer", accountRef: "Ticket #625369 · Member 571220", nextStep: "Read reply (owner permission), confirm feed + photo terms" },
  { supplier: "TopDawg", channel: "Support chat", status: "contacted_reply_pending", accountRef: "Retailer ID 87089", nextStep: "Confirm CSV/API tier needed for custom store; per-product shipping" },
  { supplier: "Doba", channel: "Contact form / email reply", status: "reply_received_needs_answer", accountRef: "Retailer ID 10886691", nextStep: "Reply with Retailer ID + account email so they can locate account" },
  { supplier: "Alibaba", channel: "Alibaba support (not individual sellers yet)", status: "queued_not_sent", nextStep: "Finish sign-in, send outreach, collect manufacturer candidates + MOQs" },
  { supplier: "Spocket", channel: "—", status: "skipped", nextStep: "No free tier / no custom-store API — revisit only if that changes" },
];

export function buildOutreachMessage(supplier: string): { subject: string; body: string } {
  return {
    subject: `NED SPEND × ${supplier} — dropshipping partnership for our own marketplace`,
    body: [
      `Hello ${supplier} team,`,
      "",
      "We are NED SPEND (ned-spend-web.vercel.app), an online marketplace launching a curated store across Home & Kitchen, Pet Supplies, and Car Accessories. We sell on our own website and need suppliers who ship directly to our customers — we never see or touch a package.",
      "",
      "Could you please confirm:",
      "1. Dropshipping / direct-to-customer fulfillment for an independent custom website (not Shopify)?",
      "2. Complete product catalog access, with wholesale prices, descriptions, and variations?",
      "3. Real product photos with written commercial image permission, and permission for NED SPEND to resell your products?",
      "4. Inventory API or CSV/XML feed for stock, prices, and order submission?",
      "5. Shipping rates, warehouse locations, and delivery estimates to US customers?",
      "6. Tracking updates per order, and your return / refund policy (including damaged or wrong items)?",
      "",
      "We start curated (about 40 products), verify quality and margins, then scale volume with suppliers who perform. Please send details and next steps, including any account or plan requirements.",
      "",
      "Thank you,",
      "Jamir Mitchell",
      "Founder, NED SPEND",
      "Nedspend689@gmail.com",
    ].join("\n"),
  };
}
