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
//
// Styling: Tailwind utilities + shared ui components (PageShell, Card,
// Input, Select, Button, Table). No behaviour changed.

"use client";

import { useEffect, useState } from "react";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Select } from "../../components/ui/select";
import { Card, CardContent } from "../../components/ui/card";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "../../components/ui/table";
import {
  PageShell,
  PageNote,
  FlagNote,
  SeedBanner,
  Field,
  FormGrid,
} from "../../components/ui/page-shell";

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

function StatCard({ value, label }: { value: number; label: string }) {
  return (
    <Card>
      <CardContent className="p-4">
        <b className="block font-display text-[26px] font-extrabold text-[#172b4a]">{value}</b>
        <span className="text-[11px] text-muted">{label}</span>
      </CardContent>
    </Card>
  );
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
    <PageShell backHref="/" eyebrow="NED SPEND · SELLER CENTER" title="Seller center">
      <PageNote>
        Signed in as {userEmail ?? "seller"}. Your store is not set up in
        Supabase yet — product drafts below are saved in this browser only
        until a seller store exists. Nothing here writes to the live
        database, and no orders exist yet because checkout is not
        connected.
      </PageNote>

      <div className="my-5 grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <StatCard value={drafts.length} label="My products (drafts)" />
        <StatCard value={0} label="Orders" />
        <StatCard value={drafts.filter((d) => d.status === "pending_review").length} label="Pending review" />
        <StatCard value={seedProducts.length} label="Reference catalog products" />
      </div>

      <section>
        <h3 className="my-4 font-display text-base font-extrabold text-[#142a4c]">Add a product</h3>
        <PageNote>
          New listings start as pending_review. An admin approves them
          before they appear in the store — sellers cannot publish their
          own products (migration 0004).
        </PageNote>
        <form onSubmit={submit}>
          <FormGrid>
            <Field label="Product name">
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Trunk Organizer Pro" />
            </Field>
            <Field label="Category">
              <Select value={category} onChange={(e) => setCategory(e.target.value)}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Price ($)">
              <Input value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" placeholder="29.99" />
            </Field>
            <Field label="Stock (units)">
              <Input value={stock} onChange={(e) => setStock(e.target.value)} inputMode="numeric" placeholder="50" />
            </Field>
            <div className="sm:col-span-2">
              <Button type="submit">Save as draft</Button>
            </div>
          </FormGrid>
        </form>
        {error && <FlagNote>⚠ {error}</FlagNote>}
        {notice && <SeedBanner>{notice}</SeedBanner>}
      </section>

      <section>
        <h3 className="my-4 font-display text-base font-extrabold text-[#142a4c]">My products</h3>
        {drafts.length === 0 ? (
          <PageNote>
            No products yet. Add your first product above — it will be
            saved as a draft pending admin review.
          </PageNote>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Stock</TableHead>
                <TableHead>Status</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {drafts.map((d) => (
                <TableRow key={d.id}>
                  <TableCell>{d.name}</TableCell>
                  <TableCell>{d.category}</TableCell>
                  <TableCell>${d.price.toFixed(2)}</TableCell>
                  <TableCell>{d.stock}</TableCell>
                  <TableCell>pending_review</TableCell>
                  <TableCell>
                    <button className="border-0 bg-transparent p-0 text-[10px] text-[#8a96a7] hover:text-brand" onClick={() => removeDraft(d.id)}>
                      Delete draft
                    </button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </section>

      <section>
        <h3 className="my-4 font-display text-base font-extrabold text-[#142a4c]">Orders</h3>
        <PageNote>
          No orders yet. Checkout is not connected, so no customer has
          placed an order and no supplier order has been routed. When
          checkout lands, orders for your products will appear here with
          their fulfilment status.
        </PageNote>
      </section>

      <section>
        <h3 className="my-4 font-display text-base font-extrabold text-[#142a4c]">Reference catalog — NED SPEND&apos;s own products</h3>
        <PageNote>
          These {seedProducts.length} bundles are NED SPEND&apos;s own
          supplier-direct products, not your listings. They are shown so
          you can see the format a listing needs.
        </PageNote>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Product</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Price</TableHead>
              <TableHead>Stock</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {seedProducts.map((p) => (
              <TableRow key={p.slug}>
                <TableCell>{p.name}</TableCell>
                <TableCell>{p.category}</TableCell>
                <TableCell>${p.price.toFixed(2)}</TableCell>
                <TableCell>{p.availableStock}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </section>
    </PageShell>
  );
}
