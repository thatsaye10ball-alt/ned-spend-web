// NED SPEND — supplier dashboard (Milestone 5).
//
// Supplier registration + connection status + catalog management.
// Registration is a DRAFT saved in this browser only (localStorage)
// until a supplier record exists in Supabase — nothing here sends
// anything anywhere, and no credentials are collected on this page.
// Supplier credentials are stored securely server-side only (never in
// the browser) when a real integration is connected. Supplier costs
// never appear on this page — the catalog view shows stock and sync
// status only.

import { getSupplierSummaries } from "../../lib/catalog";
import SupplierDashboard from "./SupplierDashboard";

export function generateMetadata() {
  return {
    title: "Supplier dashboard — NED SPEND",
    description: "Register as a NED SPEND supplier, check connection status, and manage your catalog.",
  };
}

export default function SupplierPage() {
  const suppliers = getSupplierSummaries();
  return <SupplierDashboard suppliers={suppliers} />;
}
