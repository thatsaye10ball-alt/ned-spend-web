// NED SPEND — policy page content (honest drafts, pre-launch).
// These describe how the store WILL operate. Checkout is not connected
// yet, so no order can be placed and nothing here is a live contract.
// Final wording needs owner + counsel review before real payments.
export interface Policy { slug: string; title: string; intro: string; sections: { heading: string; body: string }[] }
export const POLICIES: Policy[] = [
  { slug: "shipping", title: "Shipping policy", intro: "Draft — final version published before checkout opens. No orders can be placed yet.",
    sections: [
      { heading: "Supplier-direct delivery", body: "NED SPEND products ship directly from the approved supplier to you — we never see or touch your package. A supplier is contacted only after your payment is verified." },
      { heading: "Delivery estimates", body: "Each listing shows a delivery estimate from its supplier. Estimates are not guarantees; the confirmed estimate is shown at checkout before you pay. Tracking appears in your account once the supplier ships." },
      { heading: "Shipping cost", body: "Shipping is calculated at checkout. Until carrier quotes are connected, checkout shows a clearly labeled flat estimate — never presented as a live carrier quote." },
      { heading: "Tracking your order", body: "Once the supplier ships, the carrier and tracking number appear on your order page in your account. If no tracking is shown, your order has not shipped yet — we never display a tracking number before the carrier issues one." },
      { heading: "Delays", body: "If an order is delayed beyond its estimate, contact us through the Help page and we will follow up with the supplier and update your order timeline." },
    ] },
  { slug: "returns", title: "Returns & refunds", intro: "Draft — final version published before checkout opens. No orders can be placed yet.",
    sections: [
      { heading: "How to request a return", body: "Request a return from the order page in your account and tell us what arrived and what was wrong. Every request starts as pending review — nothing is refunded automatically, and you will hear back once it has been reviewed." },
      { heading: "Damaged, wrong or missing items", body: "Tell us within 30 days of delivery with photos where possible. Depending on the supplier's terms, the outcome is a replacement, reshipment or refund to your original payment method." },
      { heading: "Change of mind", body: "Change-of-mind returns depend on the supplier for that product and are stated on the listing before you buy. Some supplier-direct items cannot be returned for change of mind; we will never hide that." },
      { heading: "Refunds", body: "Approved refunds are issued to your original payment method after review — never as store credit unless you choose it. Once issued, timing depends on your bank." },
    ] },
  { slug: "privacy", title: "Privacy policy", intro: "Draft — final version published before checkout opens, after owner/counsel review.",
    sections: [
      { heading: "What we collect", body: "Account email, shipping address for orders, and order history. Cart and wishlist are stored in your browser until account sync exists. We do not collect card details on this site — payments will be handled by the payment provider." },
      { heading: "How it is used", body: "To fulfill orders (your name and address go to the supplier shipping your order), show tracking, handle returns, and prevent fraud. We do not sell personal information." },
      { heading: "Supplier costs", body: "Supplier names, wholesale costs and margins are internal and are never shown to shoppers." },
      { heading: "Your choices", body: "Contact us through the Help page to access or delete your account data, subject to records we must keep for tax and fraud prevention." },
    ] },
  { slug: "terms", title: "Terms of service", intro: "Draft — final version published before checkout opens, after owner/counsel review.",
    sections: [
      { heading: "The store", body: "NED SPEND is a supplier-direct marketplace. Listings, prices and availability can change; a product is only sold when stock is confirmed and payment is verified." },
      { heading: "Prices and discounts", body: "Discounts are shown only against a genuine compare-at price. We do not use fake reviews, fake scarcity or countdown pressure." },
      { heading: "Orders", body: "An order is accepted when payment is verified and a supplier confirms fulfillment. If a supplier cannot fulfill it, the order is cancelled and refunded in full." },
      { heading: "Accounts", body: "Keep your sign-in secure. Seller and supplier accounts require approval before anything can be published or sold." },
    ] },
];
export function getPolicy(slug: string): Policy | undefined { return POLICIES.find((p) => p.slug === slug); }
