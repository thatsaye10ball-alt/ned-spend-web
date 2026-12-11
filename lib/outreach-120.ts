// NED SPEND — 120 supplier outreach queue. SERVER/ADMIN ONLY.
// Owner rule (2026-12-11): send all 120, batches of 20 per platform
// across 6 platforms, never the same supplier again, log in order,
// always learning/optimizing. Ready batch sent 2026-12-11: 31 sent,
// 12 skipped (logged below), remaining targets stay queued until
// contact/eligibility is confirmed. Business details only.
// Contacts are verbatim public channels from 2026-12-11 research or
// "confirm this" (never invented). Photo/resale permission, US
// shipping per SKU, and wholesale range are unknown until reply
// unless noted in docs/OUTREACH_120.md. Score = fit /100.

export type OutreachPlatform = "CJdropshipping" | "Printful" | "Wholesale2B" | "TopDawg" | "Doba" | "Alibaba";

export interface Outreach120Target {
  /** Global send order 1-120 (score-ranked, platform round-robin). */
  seq: number;
  name: string;
  category: string;
  /** Public contact channel verbatim, or "confirm this". */
  contact: string;
  score: number;
  platform: OutreachPlatform;
  accountId?: string;
  status: "sent" | "skipped" | "confirm_contact_first" | "queued_eligibility_check";
  sentDate?: string;
  statusNote?: string;
  permission: "unknown_until_reply";
}

/** Queue numbers actually sent 2026-12-11 (Gmail, logo attached,
 *  business details only, personalized one by one). */
export const OUTREACH_120_SENT_SEQ = [1, 2, 3, 9, 12, 13, 15, 16, 17, 18, 19, 20, 23, 24, 32, 35, 37, 38, 39, 40, 41, 42, 45, 49, 60, 61, 64, 70, 81, 101, 104] as const;
const SENT_SEQ = new Set<number>(OUTREACH_120_SENT_SEQ);
/** Ready targets skipped 2026-12-11, with the logged reason. */
export const OUTREACH_120_SKIPPED: Record<number, string> = {
  4: "Already contacted in follow-up batch; do not duplicate",
  6: "Phone only",
  7: "Already contacted in follow-up batch; do not duplicate",
  8: "Phone only",
  10: "Paid plan required; no free route",
  11: "No verified public email; help center/chat only",
  14: "Already contacted in follow-up batch; do not duplicate",
  25: "Phone only",
  26: "Already contacted in follow-up batch; do not duplicate",
  29: "Distributor application is case-quantity/minimum based; no accessible business email/form",
  30: "No verified public email found",
  33: "No public contact email found",
};
/** Not sent: eligibility must be confirmed before any contact. */
export const OUTREACH_120_ELIGIBILITY_QUEUED: Record<number, string> = {
  55: "Eligibility check queued: dropship restrictions must be confirmed before contact",
  76: "Eligibility check queued: e-commerce restrictions must be confirmed before contact",
  78: "Eligibility check queued: e-commerce restrictions must be confirmed before contact",
  116: "Eligibility check queued: e-commerce restrictions must be confirmed before contact",
};

const t = (seq: number, name: string, category: string, contact: string, score: number, platform: OutreachPlatform, accountId?: string): Outreach120Target => ({
  seq, name, category, contact, score, platform, accountId,
  status: SENT_SEQ.has(seq)
    ? "sent"
    : OUTREACH_120_SKIPPED[seq]
      ? "skipped"
      : OUTREACH_120_ELIGIBILITY_QUEUED[seq]
        ? "queued_eligibility_check"
        : "confirm_contact_first",
  sentDate: SENT_SEQ.has(seq) ? "2026-12-11" : undefined,
  statusNote: SENT_SEQ.has(seq)
    ? "Sent 2026-12-11 from Nedspend689@gmail.com; logo attached; awaiting reply"
    : OUTREACH_120_SKIPPED[seq] ?? OUTREACH_120_ELIGIBILITY_QUEUED[seq] ?? "Queued — confirm contact first; no contact invented",
  permission: "unknown_until_reply",
});

export const OUTREACH_120: Outreach120Target[] = [
  t(1, "Kole Imports", "Home & Kitchen", "https://www.koleimports.com/kitchen-dining/kitchen-tools-utensils", 92, "CJdropshipping", "CJ6163960"),
  t(2, "Pet Stores USA", "Pet Supplies", "CUSTOMERSERVICE@PETSTORESUSA.COM", 92, "Printful"),
  t(3, "PetDropShipper", "Pet Supplies", "Info@petdropshipper.com", 90, "Wholesale2B", "Member 571220"),
  t(4, "Doba", "Home & Kitchen", "https://www.doba.com/", 88, "TopDawg", "Retailer ID 87089"),
  t(5, "Essential Pet Products", "Pet Supplies", "confirm this", 88, "Doba", "Retailer ID 10886691"),
  t(6, "Lane's Car Products", "Car Accessories", "1-866-798-9011", 88, "Alibaba"),
  t(7, "CJdropshipping", "Home & Kitchen", "https://cjdropshipping.com/", 87, "CJdropshipping", "CJ6163960"),
  t(8, "Mirage Pet Products", "Pet Supplies", "1-800-890-5733", 86, "Printful"),
  t(9, "Iconic Pet", "Pet Supplies", "info@iconicpet.com", 85, "Wholesale2B", "Member 571220"),
  t(10, "Spocket", "Home & Kitchen", "https://www.spocket.co/", 84, "TopDawg", "Retailer ID 87089"),
  t(11, "Zendrop", "Home & Kitchen", "https://www.zendrop.com/", 83, "Doba", "Retailer ID 10886691"),
  t(12, "WholesalePet.com", "Pet Supplies", "service@wholesalepet.com", 83, "Alibaba"),
  t(13, "BeautyJoint", "Beauty", "wholesale@beautyjoint.com", 83, "CJdropshipping", "CJ6163960"),
  t(14, "TopDawg", "Home & Kitchen", "support@topdawg.com", 82, "Printful"),
  t(15, "Boss PetEdge", "Pet Supplies", "DealerServices@BossPetEdge.com", 82, "Wholesale2B", "Member 571220"),
  t(16, "SportsLife Enterprises", "Sports & Fitness", "admin@sportslifemembers.com", 82, "TopDawg", "Retailer ID 87089"),
  t(17, "Sorbus Home", "Home & Kitchen", "info@sorbushome.com", 81, "Doba", "Retailer ID 10886691"),
  t(18, "Petfairs", "Pet Supplies", "service@petfairs.com", 81, "Alibaba"),
  t(19, "Trendsi", "Clothing", "support@trendsi.com", 81, "CJdropshipping", "CJ6163960"),
  t(20, "HDS Trading / Home Basics", "Home & Kitchen", "operations@hdstrading.com", 80, "Printful"),
  t(21, "Aosom / PawHut", "Pet Supplies", "confirm this", 80, "Wholesale2B", "Member 571220"),
  t(22, "RDX Sports", "Sports & Fitness", "confirm this", 80, "TopDawg", "Retailer ID 87089"),
  t(23, "888lots", "Home & Kitchen", "lots@888lots.com", 79, "Doba", "Retailer ID 10886691"),
  t(24, "Prestige Products East", "Pet Supplies", "service@prestigeproductseast.com", 79, "Alibaba"),
  t(25, "Petra Industries", "Electronics", "800.443.6975", 79, "CJdropshipping", "CJ6163960"),
  t(26, "Wholesale2B", "Home & Kitchen", "www.wholesale2b.com", 78, "Printful"),
  t(27, "TagCo USA", "Home & Kitchen", "confirm this", 78, "Wholesale2B", "Member 571220"),
  t(28, "Pet Life / Touchdog / Dog Helios", "Pet Supplies", "confirm this", 78, "TopDawg", "Retailer ID 87089"),
  t(29, "Chemical Guys", "Car Accessories", "https://www.chemicalguys.com/pages/dealers-distributors", 78, "Doba", "Retailer ID 10886691"),
  t(30, "Sunrise Wholesale", "Home & Kitchen", "https://sunrisewholesalemerchandise.com", 77, "Alibaba"),
  t(31, "Doggie Design", "Pet Supplies", "confirm this", 77, "CJdropshipping", "CJ6163960"),
  t(32, "EPROLO", "Home & Kitchen", "eprolo.com", 76, "Printful"),
  t(33, "Core Home", "Home & Kitchen", "https://www.corehome.com/", 76, "Wholesale2B", "Member 571220"),
  t(34, "Majestic Pet", "Pet Supplies", "confirm this", 76, "TopDawg", "Retailer ID 87089"),
  t(35, "Buy4Store", "Home & Kitchen", "https://www.buy4store.com/wholesale-kitchen-organizers", 75, "Doba", "Retailer ID 10886691"),
  t(36, "Full Circle Home", "Home & Kitchen", "confirm this", 75, "Alibaba"),
  t(37, "A Pet's World", "Pet Supplies", "customerservice@apetsworld.com", 75, "CJdropshipping", "CJ6163960"),
  t(38, "RPS Distributors Inc", "Car Accessories", "sales@rpsdistributorsinc.com", 75, "Printful"),
  t(39, "GreenDropShip", "Home & Kitchen", "https://greendropship.com/", 74, "Wholesale2B", "Member 571220"),
  t(40, "Quickway Imports / Basicwise", "Home & Kitchen", "support@quickwayimports.com", 74, "TopDawg", "Retailer ID 87089"),
  t(41, "WE THINK STORAGE", "Home & Kitchen", "marketing@wethinkstorage.com", 74, "Doba", "Retailer ID 10886691"),
  t(42, "K9 Bytes", "Pet Supplies", "hello@k9bytespets.com", 74, "Alibaba"),
  t(43, "FragranceNet", "Beauty", "confirm this", 74, "CJdropshipping", "CJ6163960"),
  t(44, "Inventory Source", "Home & Kitchen", "confirm this", 73, "Printful"),
  t(45, "Whitmor", "Home & Kitchen", "questions@whitmor.com", 73, "Wholesale2B", "Member 571220"),
  t(46, "Blanka", "Beauty", "confirm this", 73, "TopDawg", "Retailer ID 87089"),
  t(47, "YBM HOME", "Home & Kitchen", "confirm this", 72, "Doba", "Retailer ID 10886691"),
  t(48, "Harold Import Company / HIC Kitchen", "Home & Kitchen", "confirm this", 72, "Alibaba"),
  t(49, "Go Pet Club", "Pet Supplies", "support@gopetclub.com", 72, "CJdropshipping", "CJ6163960"),
  t(50, "Reiko Wireless", "Electronics", "confirm this", 72, "Printful"),
  t(51, "Spectrum Diversified Designs", "Home & Kitchen", "confirm this", 71, "Wholesale2B", "Member 571220"),
  t(52, "Dropship China Pro", "Home & Kitchen", "confirm this", 71, "TopDawg", "Retailer ID 87089"),
  t(53, "Cool Pet Stuff", "Pet Supplies", "confirm this", 71, "Doba", "Retailer ID 10886691"),
  t(54, "Megagoods", "Electronics", "confirm this", 71, "Alibaba"),
  t(55, "Faire", "Home & Kitchen", "https://www.faire.com/discover/kitchen-organizer", 70, "CJdropshipping", "CJ6163960"),
  t(56, "Cheer Collection", "Home & Kitchen", "confirm this", 70, "Printful"),
  t(57, "SodaPup", "Pet Supplies", "confirm this", 70, "Wholesale2B", "Member 571220"),
  t(58, "Wholesale Makeup", "Beauty", "confirm this", 70, "TopDawg", "Retailer ID 87089"),
  t(59, "Ornavo Home", "Home & Kitchen", "confirm this", 69, "Doba", "Retailer ID 10886691"),
  t(60, "Everest Commerce", "Home & Kitchen", "wholesale@everest-commerce.com", 69, "Alibaba"),
  t(61, "Multipet International", "Pet Supplies", "info@multipetusa.com", 69, "CJdropshipping", "CJ6163960"),
  t(62, "Jubilee Beauty", "Beauty", "confirm this", 69, "Printful"),
  t(63, "DollarDays", "Home & Kitchen", "confirm this", 68, "Wholesale2B", "Member 571220"),
  t(64, "ZANFC LLC", "Home & Kitchen", "ZANFCLLC@outlook.com", 68, "TopDawg", "Retailer ID 87089"),
  t(65, "ZippyPaws", "Pet Supplies", "confirm this", 68, "Doba", "Retailer ID 10886691"),
  t(66, "US Direct", "Clothing", "confirm this", 68, "Alibaba"),
  t(67, "ScaleOrder", "Home & Kitchen", "confirm this", 67, "CJdropshipping", "CJ6163960"),
  t(68, "Coastal Pet Products", "Pet Supplies", "confirm this", 67, "Printful"),
  t(69, "Printful", "Clothing", "confirm this", 67, "Wholesale2B", "Member 571220"),
  t(70, "Stor-All Solutions", "Home & Kitchen", "Help@misco.us", 66, "TopDawg", "Retailer ID 87089"),
  t(71, "PetSafe / Kurgo", "Pet Supplies", "confirm this", 66, "Doba", "Retailer ID 10886691"),
  t(72, "Keystone Automotive Operations", "Car Accessories", "confirm this", 66, "Alibaba"),
  t(73, "Alibaba", "Home & Kitchen", "confirm this", 65, "CJdropshipping", "CJ6163960"),
  t(74, "Ethical Products / SPOT", "Pet Supplies", "confirm this", 65, "Printful"),
  t(75, "KEY Company", "Home & Kitchen", "confirm this", 64, "Wholesale2B", "Member 571220"),
  t(76, "King Wholesale Pet Goods", "Pet Supplies", "orderdesk@kingwholesale.com", 64, "TopDawg", "Retailer ID 87089"),
  t(77, "Meyer Distributing", "Car Accessories", "confirm this", 64, "Doba", "Retailer ID 10886691"),
  t(78, "Pet Palette Distribution", "Pet Supplies", "orders@petpalette.com", 63, "Alibaba"),
  t(79, "The Car Cover", "Car Accessories", "confirm this", 63, "CJdropshipping", "CJ6163960"),
  t(80, "Greenwich Trading", "Home & Kitchen", "confirm this", 62, "Printful"),
  t(81, "Phillips Pet Food & Supplies", "Pet Supplies", "info@phillipspet.com", 62, "Wholesale2B", "Member 571220"),
  t(82, "CWR Distribution", "Electronics", "confirm this", 62, "TopDawg", "Retailer ID 87089"),
  t(83, "Hypercel", "Electronics", "confirm this", 61, "Doba", "Retailer ID 10886691"),
  t(84, "The Kitchen Wholesale", "Home & Kitchen", "confirm this", 60, "Alibaba"),
  t(85, "D&H Distributing", "Electronics", "confirm this", 60, "CJdropshipping", "CJ6163960"),
  t(86, "Vevor", "Home & Kitchen", "confirm this", 60, "Printful"),
  t(87, "FitnessZone", "Sports & Fitness", "confirm this", 59, "Wholesale2B", "Member 571220"),
  t(88, "Brentwood", "Home & Kitchen", "confirm this", 59, "TopDawg", "Retailer ID 87089"),
  t(89, "Bio-Groom", "Pet Supplies", "confirm this", 59, "Doba", "Retailer ID 10886691"),
  t(90, "AliExpress", "Home & Kitchen", "confirm this", 58, "Alibaba"),
  t(91, "Lee Mar Pet Supplies", "Pet Supplies", "confirm this", 58, "CJdropshipping", "CJ6163960"),
  t(92, "Net2Fitness", "Sports & Fitness", "confirm this", 58, "Printful"),
  t(93, "Gibson Home", "Home & Kitchen", "confirm this", 58, "Wholesale2B", "Member 571220"),
  t(94, "Prevue Pet Products", "Pet Supplies", "confirm this", 58, "TopDawg", "Retailer ID 87089"),
  t(95, "DC Pet Distribution", "Pet Supplies", "confirm this", 57, "Doba", "Retailer ID 10886691"),
  t(96, "Sunny Health Fitness", "Sports & Fitness", "confirm this", 57, "Alibaba"),
  t(97, "Elama", "Home & Kitchen", "confirm this", 57, "CJdropshipping", "CJ6163960"),
  t(98, "Southeast Pet", "Pet Supplies", "confirm this", 56, "Printful"),
  t(99, "Rage Fitness", "Sports & Fitness", "confirm this", 56, "Wholesale2B", "Member 571220"),
  t(100, "MegaChef", "Home & Kitchen", "confirm this", 56, "TopDawg", "Retailer ID 87089"),
  t(101, "SaraWest Manufacturing", "Home & Kitchen", "https://www.sarawestusa.com/private-label-cleaning-products", 55, "Doba", "Retailer ID 10886691"),
  t(102, "Keystone Pet", "Pet Supplies", "confirm this", 55, "Alibaba"),
  t(103, "York Barbell", "Sports & Fitness", "confirm this", 55, "CJdropshipping", "CJ6163960"),
  t(104, "Warsaw Chemical", "Home & Kitchen", "https://warsawchemical.com/markets/retail/", 54, "Printful"),
  t(105, "Central Pet Distribution", "Pet Supplies", "confirm this", 54, "Wholesale2B", "Member 571220"),
  t(106, "Alanic", "Clothing", "confirm this", 54, "TopDawg", "Retailer ID 87089"),
  t(107, "Davis Manufacturing", "Pet Supplies", "confirm this", 53, "Doba", "Retailer ID 10886691"),
  t(108, "Tasha Apparel", "Clothing", "confirm this", 53, "Alibaba"),
  t(109, "Groomer's Choice", "Pet Supplies", "confirm this", 52, "CJdropshipping", "CJ6163960"),
  t(110, "Bloom Wholesale", "Clothing", "confirm this", 52, "Printful"),
  t(111, "Andis Company", "Pet Supplies", "confirm this", 51, "Wholesale2B", "Member 571220"),
  t(112, "Apliiq", "Clothing", "confirm this", 51, "TopDawg", "Retailer ID 87089"),
  t(113, "Double K Industries", "Pet Supplies", "confirm this", 50, "Doba", "Retailer ID 10886691"),
  t(114, "My Online Fashion Store", "Clothing", "confirm this", 50, "Alibaba"),
  t(115, "Bulk Apothecary", "Beauty", "confirm this", 49, "CJdropshipping", "CJ6163960"),
  t(116, "West Paw", "Pet Supplies", "westpaw@westpaw.com", 48, "Printful"),
  t(117, "Sewell Direct", "Electronics", "confirm this", 48, "Wholesale2B", "Member 571220"),
  t(118, "TeleDynamics", "Electronics", "confirm this", 47, "TopDawg", "Retailer ID 87089"),
  t(119, "Turn 14 Distribution", "Car Accessories", "confirm this", 46, "Doba", "Retailer ID 10886691"),
  t(120, "Premier Performance", "Car Accessories", "confirm this", 45, "Alibaba"),
];

export function validateOutreach120(list: Outreach120Target[] = OUTREACH_120): string[] {
  const errors: string[] = [];
  if (list.length !== 120) errors.push(`expected 120 targets, got ${list.length}`);
  const names = new Set<string>();
  const perPlatform = new Map<string, number>();
  list.forEach((e, i) => {
    if (e.seq !== i + 1) errors.push(`seq ${e.seq} out of order at index ${i}`);
    const key = e.name.trim().toLowerCase();
    if (names.has(key)) errors.push(`duplicate supplier: ${e.name}`);
    names.add(key);
    perPlatform.set(e.platform, (perPlatform.get(e.platform) ?? 0) + 1);
  });
  for (const [p, n] of perPlatform) if (n !== 20) errors.push(`${p} has ${n}, expected 20`);
  for (const e of list) {
    if (e.status === "sent" && !e.sentDate) errors.push(`#${e.seq} sent without sentDate`);
    if ((e.status === "skipped" || e.status === "queued_eligibility_check") && !e.statusNote) {
      errors.push(`#${e.seq} ${e.status} without a logged reason`);
    }
  }
  return errors;
}

export const OUTREACH_120_COUNTS = {
  total: OUTREACH_120.length,
  sent: OUTREACH_120.filter((e) => e.status === "sent").length,
  skipped: OUTREACH_120.filter((e) => e.status === "skipped").length,
  confirmContactFirst: OUTREACH_120.filter((e) => e.status === "confirm_contact_first").length,
  queuedEligibilityCheck: OUTREACH_120.filter((e) => e.status === "queued_eligibility_check").length,
  queued: OUTREACH_120.filter((e) => e.status === "confirm_contact_first" || e.status === "queued_eligibility_check").length,
};
