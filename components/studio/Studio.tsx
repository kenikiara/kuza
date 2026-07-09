"use client";

// The Store Studio: everything an owner does after generation, in one place.
// Design & Edit (live preview + plain-language edits), Products, Orders,
// Payments, and Go Live. No code is ever shown — per the Kuza SOP.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { formatMoney } from "@/lib/format";
import { parseJson } from "@/lib/types";
import type { PaymentsConfig } from "@/lib/types";

type SiteDto = {
  id: string;
  name: string;
  slug: string;
  status: string;
  city: string;
  whatsapp: string;
  currency: string;
  deployedUrl: string;
  payments: string;
};

type ProductDto = {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  imageUrl: string;
  category: string;
  stock: number;
  active: boolean;
};

type OrderDto = {
  id: string;
  customerName: string;
  phone: string;
  address: string;
  items: string;
  total: number;
  status: string;
  paymentMethod: string;
  mpesaRef: string;
  createdAt: string;
};

type EditDto = { id: string; request: string; summary: string; createdAt: string };

const TABS = [
  { key: "design", label: "✨ Design & Edit" },
  { key: "products", label: "📦 Products" },
  { key: "orders", label: "🧾 Orders" },
  { key: "payments", label: "💳 Payments" },
  { key: "live", label: "🚀 Go Live" },
] as const;

export default function Studio({
  site: initialSite,
  initialProducts,
  initialOrders,
  initialEdits,
}: {
  site: SiteDto;
  initialProducts: ProductDto[];
  initialOrders: OrderDto[];
  initialEdits: EditDto[];
}) {
  const router = useRouter();
  const [site, setSite] = useState(initialSite);
  const [tab, setTab] = useState<(typeof TABS)[number]["key"]>("design");
  const [products, setProducts] = useState(initialProducts);
  const [orders, setOrders] = useState(initialOrders);
  const [edits, setEdits] = useState(initialEdits);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // --- edit chat ---
  const [editText, setEditText] = useState("");
  const [editBusy, setEditBusy] = useState(false);
  const [chat, setChat] = useState<{ role: "you" | "kuza"; text: string }[]>([]);

  async function sendEdit(e: React.FormEvent) {
    e.preventDefault();
    const request = editText.trim();
    if (!request || editBusy) return;
    setChat((c) => [...c, { role: "you", text: request }]);
    setEditText("");
    setEditBusy(true);
    const res = await fetch(`/api/sites/${site.id}/edit`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ request }),
    });
    const data = await res.json().catch(() => ({}));
    setChat((c) => [...c, { role: "kuza", text: data.summary || "Something went wrong." }]);
    if (data.ok) {
      setEdits((ed) => [
        { id: Math.random().toString(), request, summary: data.summary, createdAt: new Date().toISOString() },
        ...ed,
      ]);
      // refresh the live preview
      if (iframeRef.current) iframeRef.current.src = iframeRef.current.src;
    }
    setEditBusy(false);
  }

  // --- products ---
  const [showAdd, setShowAdd] = useState(false);
  const [pName, setPName] = useState("");
  const [pPrice, setPPrice] = useState("");
  const [pDesc, setPDesc] = useState("");
  const [pCat, setPCat] = useState("");
  const [pImg, setPImg] = useState("");
  const [pBusy, setPBusy] = useState(false);

  async function addProduct(e: React.FormEvent) {
    e.preventDefault();
    setPBusy(true);
    const res = await fetch(`/api/sites/${site.id}/products`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: pName,
        price: Math.round(parseFloat(pPrice || "0") * 100),
        description: pDesc,
        category: pCat,
        imageUrl: pImg,
      }),
    });
    if (res.ok) {
      const { product } = await res.json();
      setProducts((p) => [...p, product]);
      setPName(""); setPPrice(""); setPDesc(""); setPCat(""); setPImg("");
      setShowAdd(false);
    }
    setPBusy(false);
  }

  async function deleteProduct(pid: string) {
    if (!confirm("Remove this product from your store?")) return;
    const res = await fetch(`/api/sites/${site.id}/products/${pid}`, { method: "DELETE" });
    if (res.ok) setProducts((p) => p.filter((x) => x.id !== pid));
  }

  async function toggleProduct(p: ProductDto) {
    const res = await fetch(`/api/sites/${site.id}/products/${p.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ active: !p.active }),
    });
    if (res.ok) {
      const { product } = await res.json();
      setProducts((list) => list.map((x) => (x.id === p.id ? product : x)));
    }
  }

  // --- orders ---
  async function setOrderStatus(orderId: string, status: string) {
    const res = await fetch(`/api/sites/${site.id}/orders`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ orderId, status }),
    });
    if (res.ok) {
      const { order } = await res.json();
      setOrders((list) => list.map((o) => (o.id === orderId ? { ...o, status: order.status } : o)));
    }
  }

  // --- payments ---
  const payments = parseJson<PaymentsConfig>(site.payments, {});
  const [mpesaType, setMpesaType] = useState<"till" | "paybill">(payments.mpesa?.type || "till");
  const [shortcode, setShortcode] = useState(payments.mpesa?.shortcode || "");
  const [paySaved, setPaySaved] = useState(false);

  async function savePayments(e: React.FormEvent) {
    e.preventDefault();
    const next = JSON.stringify({ ...payments, mpesa: { type: mpesaType, shortcode } });
    const res = await fetch(`/api/sites/${site.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ payments: next }),
    });
    if (res.ok) {
      setSite((s) => ({ ...s, payments: next }));
      setPaySaved(true);
      setTimeout(() => setPaySaved(false), 2000);
    }
  }

  // --- deploy ---
  const [deployBusy, setDeployBusy] = useState(false);
  const [deployMsg, setDeployMsg] = useState("");

  async function deploy() {
    setDeployBusy(true);
    setDeployMsg("Running final checks…");
    await new Promise((r) => setTimeout(r, 800));
    setDeployMsg("Publishing your store…");
    const res = await fetch(`/api/sites/${site.id}/deploy`, { method: "POST" });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setSite((s) => ({ ...s, status: "live", deployedUrl: data.url }));
      setDeployMsg("");
    } else {
      setDeployMsg(data.error || "Deploy failed — please try again.");
    }
    setDeployBusy(false);
  }

  async function deleteSite() {
    if (!confirm(`Delete ${site.name} permanently? This cannot be undone.`)) return;
    const res = await fetch(`/api/sites/${site.id}`, { method: "DELETE" });
    if (res.ok) router.push("/dashboard");
  }

  const previewUrl = `/s/${site.slug}`;

  return (
    <div>
      {/* header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-black tracking-tight text-gray-900">{site.name}</h1>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                site.status === "live" ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"
              }`}
            >
              {site.status === "live" ? "● Live" : "Draft"}
            </span>
          </div>
          <a
            href={previewUrl}
            target="_blank"
            className="mt-0.5 inline-block text-sm text-[#0b3d2e] underline-offset-2 hover:underline"
          >
            {site.status === "live" && site.deployedUrl ? site.deployedUrl : `Preview: ${previewUrl}`} ↗
          </a>
        </div>
        <div className="flex gap-2">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                tab === t.key ? "bg-[#0b3d2e] text-white" : "bg-white text-gray-600 ring-1 ring-black/10 hover:bg-gray-50"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* ---------- DESIGN & EDIT ---------- */}
      {tab === "design" && (
        <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
          <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-black/5">
            <div className="flex items-center gap-2 border-b border-black/5 px-4 py-2.5">
              <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
              <span className="h-2.5 w-2.5 rounded-full bg-yellow-400" />
              <span className="h-2.5 w-2.5 rounded-full bg-green-400" />
              <span className="ml-3 flex-1 truncate rounded-md bg-gray-100 px-3 py-1 text-xs text-gray-500">
                kuza.app{previewUrl}
              </span>
            </div>
            <iframe
              ref={iframeRef}
              src={previewUrl}
              className="h-[70vh] w-full"
              title="Store preview"
            />
          </div>

          <div className="flex h-[74vh] flex-col rounded-2xl bg-white shadow-sm ring-1 ring-black/5">
            <div className="border-b border-black/5 p-4">
              <h2 className="font-bold text-gray-900">Edit by typing</h2>
              <p className="text-xs text-gray-500">
                Describe any change in plain language — Kuza applies it instantly.
              </p>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {chat.length === 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">Try:</p>
                  {[
                    "Make the buttons gold",
                    "Change the headline to Karibu!",
                    "Make it dark mode",
                    "Rounder corners",
                  ].map((s) => (
                    <button
                      key={s}
                      onClick={() => setEditText(s)}
                      className="block w-full rounded-xl bg-gray-50 px-3 py-2 text-left text-sm text-gray-600 hover:bg-gray-100"
                    >
                      “{s}”
                    </button>
                  ))}
                  {edits.length > 0 && (
                    <>
                      <p className="pt-3 text-xs font-semibold uppercase tracking-wide text-gray-400">
                        Recent changes
                      </p>
                      {edits.slice(0, 5).map((e) => (
                        <p key={e.id} className="text-xs text-gray-500">
                          ✓ {e.summary}
                        </p>
                      ))}
                    </>
                  )}
                </div>
              )}
              {chat.map((m, i) => (
                <div
                  key={i}
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm ${
                    m.role === "you"
                      ? "ml-auto bg-[#0b3d2e] text-white"
                      : "bg-gray-100 text-gray-800"
                  }`}
                >
                  {m.text}
                </div>
              ))}
              {editBusy && (
                <div className="max-w-[85%] rounded-2xl bg-gray-100 px-3.5 py-2.5 text-sm text-gray-400">
                  Applying…
                </div>
              )}
            </div>
            <form onSubmit={sendEdit} className="border-t border-black/5 p-3">
              <div className="flex gap-2">
                <input
                  value={editText}
                  onChange={(e) => setEditText(e.target.value)}
                  placeholder="e.g. make the buttons gold"
                  className="flex-1 rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#0b3d2e]"
                />
                <button
                  disabled={editBusy || !editText.trim()}
                  className="rounded-xl bg-[#0b3d2e] px-4 font-bold text-white disabled:opacity-40"
                >
                  →
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ---------- PRODUCTS ---------- */}
      {tab === "products" && (
        <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="font-bold text-gray-900">Products ({products.length})</h2>
              <p className="text-xs text-gray-500">
                Kuza stocked a starter catalog — edit it into your real products.
              </p>
            </div>
            <button
              onClick={() => setShowAdd((v) => !v)}
              className="rounded-full bg-[#0b3d2e] px-4 py-2 text-sm font-semibold text-white hover:brightness-125"
            >
              {showAdd ? "Cancel" : "+ Add product"}
            </button>
          </div>

          {showAdd && (
            <form onSubmit={addProduct} className="mb-6 grid gap-3 rounded-xl bg-gray-50 p-4 md:grid-cols-2">
              <input required placeholder="Product name" value={pName} onChange={(e) => setPName(e.target.value)}
                className="rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-[#0b3d2e]" />
              <input required type="number" min="1" step="0.01" placeholder={`Price (${site.currency})`} value={pPrice} onChange={(e) => setPPrice(e.target.value)}
                className="rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-[#0b3d2e]" />
              <input placeholder="Category (optional)" value={pCat} onChange={(e) => setPCat(e.target.value)}
                className="rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-[#0b3d2e]" />
              <input placeholder="Image URL (optional — we'll design one if empty)" value={pImg} onChange={(e) => setPImg(e.target.value)}
                className="rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-[#0b3d2e]" />
              <textarea placeholder="Short description" value={pDesc} onChange={(e) => setPDesc(e.target.value)} rows={2}
                className="rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-[#0b3d2e] md:col-span-2" />
              <button disabled={pBusy} className="rounded-lg bg-[#0b3d2e] py-2.5 text-sm font-bold text-white disabled:opacity-50 md:col-span-2">
                {pBusy ? "Adding…" : "Add product"}
              </button>
            </form>
          )}

          <div className="divide-y divide-black/5">
            {products.map((p) => (
              <div key={p.id} className="flex items-center gap-4 py-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.imageUrl} alt={p.name} className="h-12 w-12 rounded-lg object-cover" />
                <div className="flex-1">
                  <p className={`font-semibold ${p.active ? "text-gray-900" : "text-gray-400 line-through"}`}>
                    {p.name}
                  </p>
                  <p className="text-xs text-gray-500">
                    {formatMoney(p.price, site.currency)} · {p.stock} in stock
                    {p.category && ` · ${p.category}`}
                  </p>
                </div>
                <button
                  onClick={() => toggleProduct(p)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    p.active ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"
                  }`}
                >
                  {p.active ? "Visible" : "Hidden"}
                </button>
                <button onClick={() => deleteProduct(p.id)} className="text-sm text-gray-300 hover:text-red-500">
                  ✕
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ---------- ORDERS ---------- */}
      {tab === "orders" && (
        <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5">
          <h2 className="font-bold text-gray-900">Orders ({orders.length})</h2>
          {orders.length === 0 ? (
            <p className="mt-4 text-sm text-gray-500">
              No orders yet. Share your store link to start selling — orders and M-Pesa payments will
              appear here in real time.
            </p>
          ) : (
            <div className="mt-4 divide-y divide-black/5">
              {orders.map((o) => {
                const items = parseJson<{ name: string; qty: number }[]>(o.items, []);
                return (
                  <div key={o.id} className="flex flex-wrap items-center gap-4 py-4">
                    <div className="min-w-40 flex-1">
                      <p className="font-semibold text-gray-900">{o.customerName}</p>
                      <p className="text-xs text-gray-500">
                        {o.phone}
                        {o.address && ` · ${o.address}`}
                      </p>
                      <p className="mt-1 text-xs text-gray-600">
                        {items.map((i) => `${i.name} ×${i.qty}`).join(", ")}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-gray-900">{formatMoney(o.total, site.currency)}</p>
                      <p className="text-xs text-gray-400">
                        {o.paymentMethod.toUpperCase()}
                        {o.mpesaRef && ` · ${o.mpesaRef}`}
                      </p>
                    </div>
                    <select
                      value={o.status}
                      onChange={(e) => setOrderStatus(o.id, e.target.value)}
                      className={`rounded-full border-0 px-3 py-1.5 text-xs font-semibold ${
                        o.status === "paid"
                          ? "bg-green-100 text-green-700"
                          : o.status === "fulfilled"
                            ? "bg-blue-100 text-blue-700"
                            : o.status === "failed"
                              ? "bg-red-100 text-red-600"
                              : "bg-amber-100 text-amber-700"
                      }`}
                    >
                      <option value="pending">Pending</option>
                      <option value="paid">Paid</option>
                      <option value="fulfilled">Fulfilled</option>
                      <option value="failed">Failed</option>
                    </select>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ---------- PAYMENTS ---------- */}
      {tab === "payments" && (
        <div className="max-w-xl rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5">
          <h2 className="font-bold text-gray-900">M-Pesa</h2>
          <p className="mt-1 text-sm text-gray-500">
            Customers pay by STK push straight to your Till or Paybill. Every paid order gets an
            eTIMS-ready receipt record for KRA.
          </p>
          <form onSubmit={savePayments} className="mt-5 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              {(["till", "paybill"] as const).map((t) => (
                <button
                  type="button"
                  key={t}
                  onClick={() => setMpesaType(t)}
                  className={`rounded-xl border p-3 text-sm font-semibold capitalize transition ${
                    mpesaType === t
                      ? "border-[#0b3d2e] bg-[#0b3d2e] text-white"
                      : "border-gray-300 text-gray-600 hover:border-gray-400"
                  }`}
                >
                  {t === "till" ? "Buy Goods (Till)" : "Paybill"}
                </button>
              ))}
            </div>
            <div>
              <label className="mb-1 block text-sm font-semibold text-gray-800">
                {mpesaType === "till" ? "Till number" : "Paybill number"}
              </label>
              <input
                value={shortcode}
                onChange={(e) => setShortcode(e.target.value)}
                placeholder="e.g. 123456"
                className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none focus:border-[#0b3d2e]"
              />
            </div>
            <button className="rounded-full bg-[#0b3d2e] px-6 py-2.5 text-sm font-bold text-white hover:brightness-125">
              {paySaved ? "✓ Saved" : "Save payment details"}
            </button>
          </form>
          <div className="mt-6 rounded-xl bg-amber-50 p-4 text-xs text-amber-800">
            💡 Until your Safaricom Daraja credentials are connected by the Kuza team, checkout runs
            in demo mode — orders flow through end-to-end so you can test everything safely.
          </div>
        </div>
      )}

      {/* ---------- GO LIVE ---------- */}
      {tab === "live" && (
        <div className="grid max-w-4xl gap-6 md:grid-cols-2">
          <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5">
            <h2 className="font-bold text-gray-900">🚀 Kuza hosting (recommended)</h2>
            <p className="mt-1 text-sm text-gray-500">
              One click. Your store goes live instantly on Kuza's fast hosting with a shareable
              link, working M-Pesa checkout, SEO sitemap and all.
            </p>
            {site.status === "live" ? (
              <div className="mt-5 rounded-xl bg-green-50 p-4">
                <p className="text-sm font-semibold text-green-800">Your store is live! 🎉</p>
                <a href={site.deployedUrl} target="_blank" className="mt-1 block break-all text-sm text-green-700 underline">
                  {site.deployedUrl}
                </a>
                <button
                  onClick={() => navigator.clipboard.writeText(site.deployedUrl)}
                  className="mt-3 rounded-full bg-green-600 px-4 py-2 text-xs font-bold text-white"
                >
                  Copy link to share
                </button>
              </div>
            ) : (
              <button
                onClick={deploy}
                disabled={deployBusy}
                className="mt-5 w-full rounded-full bg-[#0b3d2e] py-3.5 font-bold text-white transition hover:brightness-125 disabled:opacity-60"
              >
                {deployBusy ? deployMsg || "Publishing…" : "Publish my store →"}
              </button>
            )}
            {deployMsg && !deployBusy && <p className="mt-3 text-sm text-red-600">{deployMsg}</p>}
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5">
            <h2 className="font-bold text-gray-900">📁 I have my own hosting (cPanel)</h2>
            <p className="mt-1 text-sm text-gray-500">
              Download your whole site as a ready-to-upload package with a step-by-step guide for
              Truehost, HostPinnacle, Safaricom hosting and any other cPanel host.
            </p>
            <a
              href={`/api/sites/${site.id}/export`}
              className="mt-5 block w-full rounded-full border-2 border-[#0b3d2e] py-3 text-center font-bold text-[#0b3d2e] transition hover:bg-[#0b3d2e] hover:text-white"
            >
              Download website package (.zip)
            </a>
            <p className="mt-3 text-xs text-gray-400">
              Includes every page, SEO files and a plain-language upload guide. Orders on the
              exported version arrive via WhatsApp.
            </p>
          </div>

          <div className="rounded-2xl border border-red-100 bg-white p-6 md:col-span-2">
            <h3 className="text-sm font-bold text-red-600">Danger zone</h3>
            <div className="mt-3 flex items-center justify-between">
              <p className="text-sm text-gray-500">Delete this store and all its products and orders.</p>
              <button
                onClick={deleteSite}
                className="rounded-full border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"
              >
                Delete store
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="mt-8">
        <Link href="/dashboard" className="text-sm text-gray-400 hover:text-gray-600">
          ← All stores
        </Link>
      </div>
    </div>
  );
}
