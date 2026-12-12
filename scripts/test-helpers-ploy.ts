import { allowedFrontOrigin, ployReturnOrigin, toPublicProduct, trackingSummary } from "../lib/backend-api";
export { AUTOMATIONS, autoBuyAllowed, planAutomation } from "../lib/automations";
export const allowedFrontOriginTest = (o: string) => allowedFrontOrigin(o, "");
export const toPublicProductTest = () => toPublicProduct({ slug: "x", name: "X", category: "Pet Supplies", price: 39.99, compareAtPrice: 43.76, blurb: "b", contents: [], availableStock: 376, stockConfirmed: false, deliveryDaysMin: 0, deliveryDaysMax: 0 });
export const trackingSummaryTest = () => trackingSummary([{ carrier: "UPS", tracking_number: "1Z999AA10123456784", tracking_url: "https://www.ups.com/track", status: "in_transit", updated_at: "2026-12-11T00:00:00Z" }]);

export const ployReturnOriginTest = (origin: string) => ployReturnOrigin(new Request("https://ned-spend-web.vercel.app/api/checkout/session", { headers: { origin } }), {});
