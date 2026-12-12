// NED SPEND — professional supplier outreach template + send queue.
// NOTHING here sends email. Follow-ups to the five platform suppliers
// were sent 2026-12-11 (see lib/supplier-outreach-log.ts); Alibaba
// remains queued and Spocket skipped. Future sends go one by one with
// the owner's go-ahead, business details only — never bulk-spam,
// never personal information.
//
// Signature rules: business name, tagline, website and business email
// only. Where the channel supports it, the NED SPEND logo image is
// embedded in the signature (see buildOutreachHtmlSignature) — the
// message text itself never announces an attachment.

export const OUTREACH_SENDING_ENABLED = false;

export const OUTREACH_BUSINESS_EMAIL = "Nedspend689@gmail.com";
export const OUTREACH_WEBSITE = "https://ned-spend-web.vercel.app";
/** Brand logo for the email signature (public/ned-spend-logo.png). */
export const OUTREACH_LOGO_URL = `${OUTREACH_WEBSITE}/ned-spend-logo.png`;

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

/** Plain-text signature block — business details only, no personal name. */
export function buildOutreachSignature(): string {
  return [
    "Kind regards,",
    "Founder, NED SPEND — Shop More. Spend Less.",
    `${OUTREACH_WEBSITE} · ${OUTREACH_BUSINESS_EMAIL}`,
  ].join("\n");
}

/**
 * HTML signature with the logo image, for email channels that support
 * it. The logo is part of the signature itself — no attachment is
 * announced in the message text.
 */
export function buildOutreachHtmlSignature(): string {
  return [
    `<p style="margin:0 0 4px">Kind regards,<br>`,
    `<strong>Founder, NED SPEND</strong> — Shop More. Spend Less.<br>`,
    `<a href="${OUTREACH_WEBSITE}">${OUTREACH_WEBSITE}</a> · `,
    `<a href="mailto:${OUTREACH_BUSINESS_EMAIL}">${OUTREACH_BUSINESS_EMAIL}</a></p>`,
    `<p style="margin:8px 0 0"><a href="${OUTREACH_WEBSITE}">` +
      `<img src="${OUTREACH_LOGO_URL}" alt="NED SPEND — Shop More. Spend Less." ` +
      `width="72" height="72" style="display:block;border:0"></a></p>`,
  ].join("");
}

/**
 * Professional partnership-inquiry template. Personalize the supplier,
 * and optionally the lead category and the platform the account sits on.
 * The ask is explicit and complete: catalog, wholesale pricing, photo
 * and resale permission, shipping, tracking, returns, and API/CSV —
 * each to be confirmed in writing before anything is listed or sold.
 */
export function buildOutreachMessage(
  supplier: string,
  opts: { category?: string; platform?: string } = {},
): { subject: string; body: string } {
  const accountLine = opts.platform && PLATFORM_ACCOUNT_IDS[opts.platform]
    ? `Our ${opts.platform} account: ${PLATFORM_ACCOUNT_IDS[opts.platform]} (${OUTREACH_BUSINESS_EMAIL}).`
    : `Account email: ${OUTREACH_BUSINESS_EMAIL}.`;
  return {
    subject: `NED SPEND partnership inquiry — dropship catalog, photo permission & API/CSV (${supplier})`,
    body: [
      `Hello ${supplier} team,`,
      "",
      `We are NED SPEND (${OUTREACH_WEBSITE}), an online marketplace launching a curated store${opts.category ? `, starting with ${opts.category}` : ""} across Home & Kitchen, Pet Supplies, and Car Accessories (nine departments total). We sell on our own website and are looking for suppliers who ship directly to our customers — we never see or touch a package.`,
      accountLine,
      "",
      "Pilot parameters:",
      "• Wholesale $10–$35 per product, retailing at $30–$100",
      "• US warehouse / US shipping preferred",
      "• Around 40 pilot products to start, scaling with suppliers who perform",
      "• Our website, admin import queue, pricing (35% margin floor), order and tracking systems are built; checkout connects next",
      "",
      "Could you please confirm the following in writing?",
      "1. Fulfillment — Do you support dropshipping / direct-to-customer fulfillment for an independent custom website (not Shopify), with blind or plain packaging?",
      "2. Catalog — Can we access your complete product catalog, including descriptions, variations, and stock levels?",
      "3. Wholesale pricing — What are your wholesale prices, minimum order quantities, dropship or handling fees, and any MAP pricing or plan requirements?",
      "4. Photo & resale permission — May we resell your products on NED SPEND, and use your real product photos under written commercial image permission?",
      "5. Shipping — What are your warehouse locations, shipping rates, and delivery estimates to US customers?",
      "6. Tracking — Do you provide a tracking number and status updates for every order, so customers can follow delivery in their account?",
      "7. Returns — What is your return and refund policy, including damaged or wrong items, and who pays return shipping?",
      "8. Integration — Do you offer an inventory API or CSV/XML feed for stock, prices, and order submission to a custom website?",
      "",
      "Written confirmation on permission, pricing, and fulfillment is what lets us list products with confidence, so a reply covering the points above — plus any next steps on your side — would be appreciated.",
      "",
      "Thank you for your time.",
      "",
      buildOutreachSignature(),
    ].join("\n"),
  };
}
