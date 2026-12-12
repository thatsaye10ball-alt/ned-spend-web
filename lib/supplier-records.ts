// NED SPEND — supplier records imported from 2026-12-11 audits.
// SERVER/ADMIN ONLY. No passwords, API keys or tokens live here.
// Scores are null until measured from real orders — never invented.
import type { SupplierScorecard } from "./supplier-candidates";

export interface SupplierRecord extends SupplierScorecard {
  accountRef?: string;
  plan: string;
  feed: string;
  returns: string;
  candidatesImported: number;
}

export const SUPPLIER_RECORDS: SupplierRecord[] = [
  { supplier: "Kole Imports", status: "under_review", accountRef: "Case 169662", plan: "Free dropship (pending verification)", feed: "Customizable feed daily inventory + API after activation", returns: "Wholesale terms: RA required, confirm dropship applicability", candidatesImported: 8, priceScore: null, shippingSpeedScore: null, reliabilityScore: null, cancellationRate: null, imagePermission: "pending", resalePermission: "pending", lastSyncedAt: null, notes: "Registration submitted 2026-12-11 pending verification; photo permission unconfirmed blocks publish." },
  { supplier: "CJdropshipping", status: "contacted", accountRef: "CJ6163960", plan: "Free", feed: "Custom-website API unconfirmed; Excel order import, CSV not supported", returns: "China warehouse within 30 days, customer pays return shipping; damaged/wrong proof-based", candidatesImported: 40, priceScore: null, shippingSpeedScore: null, reliabilityScore: null, cancellationRate: null, imagePermission: "pending", resalePermission: "pending", lastSyncedAt: null, notes: "Best margins so far (US warehouse). Photo/resale permission asked, not confirmed — blocks publish." },
  { supplier: "Printful", status: "contacted", plan: "Free", feed: "Full REST API, private token for custom store (no token created)", returns: "Misprinted/damaged/defective within 30 days; no buyer's-remorse/wrong-size", candidatesImported: 40, priceScore: null, shippingSpeedScore: null, reliabilityScore: null, cancellationRate: null, imagePermission: "pending", resalePermission: "pending", lastSyncedAt: null, notes: "NED SPEND merch; needs original artwork + mockup permission." },
  { supplier: "Wholesale2B", status: "under_review", accountRef: "Member 571220 · Ticket #625369", plan: "Free (no plan)", feed: "CSV/XML/API on $99.99/mo data plan — not bought", returns: "Per product; all sales final unless stated; damage/loss/shortage within 30 days", candidatesImported: 40, priceScore: null, shippingSpeedScore: null, reliabilityScore: null, cancellationRate: null, imagePermission: "pending", resalePermission: "pending", lastSyncedAt: null, notes: "Image use only for products ordered through Wholesale2B per terms; reply received, needs answer." },
  { supplier: "TopDawg", status: "contacted", accountRef: "Retailer ID 87089", plan: "Start Up (free)", feed: "CSV on paid tiers, API Premier only — not bought", returns: "Varies by supplier, commonly 30 days; customer usually pays return shipping", candidatesImported: 40, priceScore: null, shippingSpeedScore: null, reliabilityScore: null, cancellationRate: null, imagePermission: "confirmed", resalePermission: "confirmed", lastSyncedAt: null, notes: "Terms permit retailer image/content use, set own prices subject to MAP; verify per product + shipping before publish." },
  { supplier: "Doba", status: "under_review", accountRef: "Retailer ID 10886691", plan: "Free (no trial taken)", feed: "CSV Basic+, API Standard+ — not bought", returns: "Defective/wrong/damaged/lost only, report within 30 days of delivery", candidatesImported: 40, priceScore: null, shippingSpeedScore: null, reliabilityScore: null, cancellationRate: null, imagePermission: "confirmed", resalePermission: "confirmed", lastSyncedAt: null, notes: "Terms allow image/description marketing/resale use with some channel restrictions; wholesale mostly hidden on free tier. Reply received, needs Retailer ID answer." },
  { supplier: "Alibaba", status: "prospect", plan: "Free Buyer", feed: "Manufacturer-by-manufacturer; MOQs apply", returns: "Per manufacturer / Trade Assurance terms", candidatesImported: 0, priceScore: null, shippingSpeedScore: null, reliabilityScore: null, cancellationRate: null, imagePermission: "unknown", resalePermission: "unknown", lastSyncedAt: null, notes: "Candidates not yet delivered; outreach via Alibaba support only, not individual sellers yet." },
  { supplier: "Spocket", status: "paused", plan: "No free tier taken", feed: "No custom-store API/CSV (platform plugins only)", returns: "Per supplier, some no-refund", candidatesImported: 0, priceScore: null, shippingSpeedScore: null, reliabilityScore: null, cancellationRate: null, imagePermission: "confirmed", resalePermission: "pending", lastSyncedAt: null, notes: "Skipped 2026-12-11: catalog locked behind paid trial/card." },
];

/** Nine blueprint departments (storefront groups Clothing+Accessories
 *  under Fashion and Electronics under Electronics & Accessories). */
export const DEPARTMENTS = [
  "Home & Kitchen", "Pet Supplies", "Car Accessories", "Sports & Fitness",
  "Accessories", "Clothing", "Electronics", "Beauty", "Toys & Games",
] as const;
