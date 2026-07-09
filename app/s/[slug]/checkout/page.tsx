"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { clearCart, getCart } from "@/lib/cartClient";
import { formatMoney } from "@/lib/format";
import type { CartItem } from "@/lib/types";

export default function CheckoutPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const router = useRouter();
  const [items, setItems] = useState<CartItem[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [kraPin, setKraPin] = useState("");
  const [method, setMethod] = useState<"mpesa" | "cod">("mpesa");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setItems(getCart(slug));
  }, [slug]);

  const total = items.reduce((n, i) => n + i.price * i.qty, 0);

  async function placeOrder(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch(`/api/storefront/${slug}/checkout`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name, phone, address, kraPin, method, items }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      clearCart(slug);
      router.push(`/s/${slug}/order/${data.orderId}`);
    } else {
      setError(data.error || "Something went wrong — please try again.");
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-lg px-5 py-12">
      <h1
        className="text-3xl font-black tracking-tight"
        style={{ fontFamily: "var(--sf-heading-font)" }}
      >
        Checkout
      </h1>

      {items.length === 0 ? (
        <p className="mt-6" style={{ color: "var(--sf-muted)" }}>
          Your cart is empty.
        </p>
      ) : (
        <form onSubmit={placeOrder} className="mt-8 space-y-5">
          <div
            className="space-y-2 border p-4 text-sm"
            style={{
              background: "var(--sf-surface)",
              borderColor: "var(--sf-border)",
              borderRadius: "var(--sf-radius)",
            }}
          >
            {items.map((i) => (
              <div key={i.productId} className="flex justify-between">
                <span>
                  {i.name} × {i.qty}
                </span>
                <span className="font-semibold">{formatMoney(i.price * i.qty)}</span>
              </div>
            ))}
            <div
              className="flex justify-between border-t pt-2 font-bold"
              style={{ borderColor: "var(--sf-border)" }}
            >
              <span>Total</span>
              <span>{formatMoney(total)}</span>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-semibold">Your name</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full border px-4 py-3 outline-none"
              style={{
                background: "var(--sf-surface)",
                borderColor: "var(--sf-border)",
                borderRadius: "var(--sf-radius)",
                color: "var(--sf-text)",
              }}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold">
              Phone number {method === "mpesa" && "(M-Pesa)"}
            </label>
            <input
              required
              type="tel"
              placeholder="07XX XXX XXX"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full border px-4 py-3 outline-none"
              style={{
                background: "var(--sf-surface)",
                borderColor: "var(--sf-border)",
                borderRadius: "var(--sf-radius)",
                color: "var(--sf-text)",
              }}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold">
              Delivery address
            </label>
            <input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Estate, street, house/apt"
              className="w-full border px-4 py-3 outline-none"
              style={{
                background: "var(--sf-surface)",
                borderColor: "var(--sf-border)",
                borderRadius: "var(--sf-radius)",
                color: "var(--sf-text)",
              }}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold">
              KRA PIN <span className="font-normal opacity-60">(optional, for an eTIMS receipt)</span>
            </label>
            <input
              value={kraPin}
              onChange={(e) => setKraPin(e.target.value)}
              placeholder="A012345678Z"
              className="w-full border px-4 py-3 outline-none"
              style={{
                background: "var(--sf-surface)",
                borderColor: "var(--sf-border)",
                borderRadius: "var(--sf-radius)",
                color: "var(--sf-text)",
              }}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            {(
              [
                { key: "mpesa", label: "M-Pesa", hint: "Pay now by STK push" },
                { key: "cod", label: "Pay on delivery", hint: "Cash or M-Pesa on arrival" },
              ] as const
            ).map((m) => (
              <button
                type="button"
                key={m.key}
                onClick={() => setMethod(m.key)}
                className="border p-3 text-left text-sm transition"
                style={{
                  background: method === m.key ? "var(--sf-primary)" : "var(--sf-surface)",
                  color: method === m.key ? "var(--sf-primary-text)" : "var(--sf-text)",
                  borderColor: method === m.key ? "var(--sf-primary)" : "var(--sf-border)",
                  borderRadius: "var(--sf-radius)",
                }}
              >
                <span className="font-bold">{m.label}</span>
                <br />
                <span className="opacity-70">{m.hint}</span>
              </button>
            ))}
          </div>

          {error && <p className="text-sm text-red-500">{error}</p>}

          <button
            disabled={busy}
            className="w-full py-4 text-base font-bold transition hover:brightness-110 disabled:opacity-50"
            style={{
              background: "var(--sf-primary)",
              color: "var(--sf-primary-text)",
              borderRadius: "var(--sf-radius)",
            }}
          >
            {busy
              ? "Placing order…"
              : method === "mpesa"
                ? `Pay ${formatMoney(total)} with M-Pesa`
                : "Place order"}
          </button>
        </form>
      )}
    </main>
  );
}
