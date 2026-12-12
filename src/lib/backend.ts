const DEFAULT_BACKEND = "https://ned-spend-web-git-preview-frontpage-2026-12-11-jamir-mitchell.vercel.app";

export const BACKEND_URL = (import.meta.env.PUBLIC_BACKEND_URL || DEFAULT_BACKEND).replace(/\/$/, "");
export const backendLinks = {
  checkout: `${BACKEND_URL}/checkout`,
  orders: `${BACKEND_URL}/account/orders`,
  tracking: (orderId: string) => `${BACKEND_URL}/orders/${encodeURIComponent(orderId)}`,
  returns: `${BACKEND_URL}/account/orders`,
  catalogApi: `${BACKEND_URL}/api/catalog`,
  ordersApi: `${BACKEND_URL}/api/orders`,
  healthApi: `${BACKEND_URL}/api/health`,
};
