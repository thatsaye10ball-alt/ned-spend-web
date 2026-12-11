// NED SPEND — professional supplier outreach template + mass-send queue.
// NOTHING here sends email. Follow-ups to the five platform suppliers
// were sent 2026-12-11 (see lib/supplier-outreach-log.ts); Alibaba
// remains queued and Spocket skipped. Future sends go one by one with
// the owner's go-ahead, business details only — never bulk-spam.

export const OUTREACH_SENDING_ENABLED = false;

export interface OutreachTarget {
  supplier: string;
  channel: string;
  status: "contacted_reply_pending" | "reply_received_needs_answer" | "queued_not_sent" | "skipped";
  accountRef?: string;
  nextStep: string;
}

export const OUTREACH_QUEUE: OutreachTarget[] = [
  { supplier: "CJdropshipping", channel: "Help Center chat / support", status: "contacted_reply_pending", accountRef: "CJ6163960", nextStep: "Follow-up sent 2026-12-11; confirm photo/resale permission + custom-website API in writing" },
  { supplier: "Printful", channel: "Contact form", status: "contacted_reply_pending", nextStep: "Follow-up sent 2026-12-11; confirm API token + mockup/photo use for NED SPEND merch" },
  { supplier: "Wholesale2B", channel: "Support ticket", status: "contacted_reply_pending", accountRef: "Ticket #625369 · Member 571220", nextStep: "Follow-up sent 2026-12-11 in ticket; wait for reply, follow up 2026-12-18 if none" },
  { supplier: "TopDawg", channel: "Support chat", status: "contacted_reply_pending", accountRef: "Retailer ID 87089", nextStep: "Follow-up sent 2026-12-11; confirm CSV/API tier needed for custom store; per-product shipping" },
  { supplier: "Doba", channel: "Contact form", status: "contacted_reply_pending", accountRef: "Retailer ID 10886691", nextStep: "Follow-up sent 2026-12-11 with Retailer ID; wait for reply, follow up 2026-12-18 if none" },
  { supplier: "Alibaba", channel: "Alibaba support (not individual sellers yet)", status: "queued_not_sent", nextStep: "Finish sign-in, send outreach, collect manufacturer candidates + MOQs" },
  { supplier: "Spocket", channel: "—", status: "skipped", nextStep: "No free tier / no custom-store API — revisit only if that changes" },
];

export const PLATFORM_ACCOUNT_IDS: Record<string, string> = {
  CJdropshipping: "Account ID CJ6163960",
  Wholesale2B: "Member ID 571220",
  TopDawg: "Retailer ID 87089",
  Doba: "Retailer ID 10886691",
  Printful: "Account email Nedspend689@gmail.com",
  Alibaba: "Account email Nedspend689@gmail.com",
};

/** Professional template with everything a supplier needs + logo
 *  signature block (logo image in signature where channel supports it). Personalize supplier/category/platform. */
export function buildOutreachMessage(
  supplier: string,
  opts: { category?: string; platform?: string } = {},
): { subject: string; body: string } {
  const accountLine = opts.platform && PLATFORM_ACCOUNT_IDS[opts.platform]
    ? `Our ${opts.platform} account: ${PLATFORM_ACCOUNT_IDS[opts.platform]} (Nedspend689@gmail.com).`
    : "Account email: Nedspend689@gmail.com.";
  return {
    subject: `NED SPEND × ${supplier} — dropshipping partnership for our own marketplace`,
    body: [
      `Hello ${supplier} team,`,
      "",
      `We are NED SPEND (https://ned-spend-web.vercel.app), an online marketplace launching a curated store${opts.category ? `, starting with ${opts.category}` : ""} across Home & Kitchen, Pet Supplies, and Car Accessories (nine departments total). We sell on our own website and need suppliers who ship directly to our customers — we never see or touch a package.`,
      accountLine,
      "Target range: wholesale $10–$35, retail $30–$100, US warehouse/shipping preferred, about 40 pilot products, then scale with suppliers who perform. Our website, admin import queue, pricing (35% margin floor), orders and tracking system are built; checkout connects next.",
      "",
      "Could you please confirm in writing:",
      "1. Dropshipping / direct-to-customer fulfillment for an independent custom website (not Shopify), blind/plain packaging?",
      "2. Complete product catalog access, with wholesale prices, descriptions, and variations?",
      "3. Real product photos with written commercial image permission, and permission for NED SPEND to resell your products?",
      "4. Inventory API or CSV/XML feed for stock, prices, and order submission?",
      "5. Shipping rates, warehouse locations, and delivery estimates to US customers?",
      "6. Tracking updates per order, and your return / refund policy (including damaged or wrong items, who pays return shipping)?",
      "7. Minimum order, dropship fees, MAP pricing, and any account or plan requirements?",
      "",
      "Please send details and next steps. Thank you,",
      "",
      "Founder, NED SPEND — Shop More. Spend Less.",
      "https://ned-spend-web.vercel.app · Nedspend689@gmail.com",
    ].join("\n"),
  };
}
