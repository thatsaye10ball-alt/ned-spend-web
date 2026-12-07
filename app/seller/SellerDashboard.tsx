// NED SPEND — seller center dashboard (client component).
//
// What a seller sees:
//   * Dashboard: product count, orders (none yet — no checkout), draft
//     products awaiting review.
//   * My products: the 6 seed bundles are NED SPEND's own supplier-direct
//     products (seller_id null in the DB) — shown here as a reference
//     catalog, clearly labelled, NOT as the seller's own listings.
//     The seller's OWN products are the drafts below.
//   * Add a product: client-side validation, saved as a local draft with
//     status "pending_review". A seller CANNOT publish a listing —
//     migration 0004's trigger blocks non-admins from changing a
//     product's status, and an admin must approve it. Drafts stay in
//     this browser (localStorage) until a seller store exists in
//     Supabase and the form can insert via RLS — that step needs the
//     user to create a seller account/store first. Nothing here writes
//     to the live database.
//   * Orders: no orders yet — checkout is not connected, so no seller
//     has any orders to fulfil.

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export interface SellerDraft {
  id: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  status: "pending_review";
  createdAt: string;
}

const DRAFTS_KEY = "ned-spend-seller-drafts";
const CATEGORIES = ["Car Accessories", "Pet Supplies", "Home & Kitchen"];

function loadDrafts(): SellerDraft[] {
  try {
    const raw = localStorage.getItem(DRAFTS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SellerDraft[]) : [];
  } catch {
    return [];
  }
}

export default function SellerDashboard({
  seedProducts,
  userEmail,
}: {
  seedProducts: { slug: string; name: string; category: string; price: number; availableStock: number }[];
  userEmail: string | undefined;
}) {
  const [drafts, setDrafts] = useState<SellerDraft[]>([]);
  const [name, setName] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    setDrafts(loadDrafts());
  }, []);

  const saveDraft = (draft: SellerDraft) => {
    const next = [draft, ...drafts];
    setDrafts(next);
    try {
      localStorage.setItem(DRAFTS_KEY, JSON.stringify(next));
    } catch {
      // Storage blocked — the draft still shows in this session.
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const priceNum = Number(price);
    const stockNum = Number(stock);
    if (name.trim().length < 3) {
      setError("Product name must be at least 3 characters.");
      return;
    }
    if (!Number.isFinite(priceNum) || priceNum <= 0) {
      setError("Price must be a number greater than $0.");
      return;
    }
    if (priceNum > 10000) {
      setError("Price looks wrong — over $10,000. Check it and try again.");
      return;
    }
    if (!Number.isInteger(stockNum) || stockNum < 0) {
      setError("Stock must be a whole number of 0 or more.");
      return;
    }
    setError("");
    saveDraft({
      id: `draft-${Date.now()}`,
      name: name.trim(),
      category,
      price: Math.round(priceNum * 100) / 100,
      stock: stockNum,
      status: "pending_review",
      createdAt: new Date().toISOString().slice(0, 10),
    });
    setNotice(
      "Draft saved as pending_review. An admin must approve it before it can be listed — sellers cannot publish their own products.",
    );
    setName("");
    setPrice("");
    setStock("");
  };

  const removeDraft = (id: string) => {
    const next = drafts.filter((d) => d.id !== id);
    setDrafts(next);
    try {
      localStorage.setItem(DRAFTS_KEY, JSON.stringify(next));
    } catch {
      // Storage blocked — the list still updates in this session.
    }
  };

  return (
    <main className="admin-wrap">
      <p>
        <Link href="/">← Back to storefront</Link>
      </p>
      <span className="eyebrow blue">NED SPEND · SELLER CENTER</span>
      <h2>Seller center</h2>
      <p className="admin-note">
        Signed in as {userEmail ?? "seller"}. Your store is not set up in
        Supabase yet — product drafts below are saved in this browser only
        until a seller store exists. Nothing here writes to the live
        database, and no orders exist yet because checkout is not
        connected.
      </p>

      <div className="admin-cards">
        <div className="admin-card">
          <b>{drafts.length}</b>
          <span>My products (drafts)</span>
        </div>
        <div className="admin-card">
          <b>0</b>
          <span>Orders</span>
        </div>
        <div className="admin-card">
          <b>{drafts.filter((d) => d.status === "pending_review").length}</b>
          <span>Pending review</span>
        </div>
        <div className="admin-card">
          <b>{seedProducts.length}</b>
          <span>Reference catalog products</span>
        </div>
      </div>

      <section>
        <h3>Add a product</h3>
        <p className="admin-note">
          New listings start as pending_review. An admin approves them
          before they appear in the store — sellers cannot publish their
          own products (migration 0004).
        </p>
        <form className="form-grid" onSubmit={submit}>
          <label className="form-field">
            Product name
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Trunk Organizer Pro" />
          </label>
          <label className="form-field">
            Category
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <label className="form-field">
            Price ($)
            <input value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" placeholder="29.99" />
          </label>
          <label className="form-field">
            Stock (units)
            <input value={stock} onChange={(e) => setStock(e.target.value)} inputMode="numeric" placeholder="50" />
          </label>
          <button className="primary" type="submit">
            Save as draft
          </button>
        </form>
        {error && <p className="admin-flag">⚠ {error}</p>}
        {notice && <p className="seed-banner">{notice}</p>}
      </section>

      <section>
        <h3>My products</h3>
        {drafts.length === 0 ? (
          <p className="admin-note">
            No products yet. Add your first product above — it will be
            saved as a draft pending admin review.
          </p>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {drafts.map((d) => (
                <tr key={d.id}>
                  <td>{d.name}</td>
                  <td>{d.category}</td>
                  <td>${d.price.toFixed(2)}</td>
                  <td>{d.stock}</td>
                  <td>pending_review</td>
                  <td>
                    <button className="remove" onClick={() => removeDraft(d.id)}>
                      Delete draft
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section>
        <h3>Orders</h3>
        <p className="admin-note">
          No orders yet. Checkout is not connected, so no customer has
          placed an order and no supplier order has been routed. When
          checkout lands, orders for your products will appear here with
          their fulfilment status.
        </p>
      </section>

      <section>
        <h3>Reference catalog — NED SPEND&apos;s own products</h3>
        <p className="admin-note">
          These {seedProducts.length} bundles are NED SPEND&apos;s own
          supplier-direct products, not your listings. They are shown so
          you can see the format a listing needs.
        </p>
        <table className="admin-table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Category</th>
              <th>Price</th>
              <th>Stock</th>
            </tr>
          </thead>
          <tbody>
            {seedProducts.map((p) => (
              <tr key={p.slug}>
                <td>{p.name}</td>
                <td>{p.category}</td>
                <td>${p.price.toFixed(2)}</td>
                <td>{p.availableStock}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </main>
  );
}
