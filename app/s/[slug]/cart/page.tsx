"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";
import { getCart, removeFromCart, updateQty } from "@/lib/cartClient";
import { formatMoney } from "@/lib/format";
import type { CartItem } from "@/lib/types";

export default function CartPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const [items, setItems] = useState<CartItem[] | null>(null);

  useEffect(() => {
    const update = () => setItems(getCart(slug));
    update();
    window.addEventListener("kuza-cart", update);
    return () => window.removeEventListener("kuza-cart", update);
  }, [slug]);

  if (items === null) return <div className="mx-auto max-w-3xl px-5 py-16" />;

  const total = items.reduce((n, i) => n + i.price * i.qty, 0);

  return (
    <main className="mx-auto max-w-3xl px-5 py-12">
      <h1
        className="text-3xl font-black tracking-tight"
        style={{ fontFamily: "var(--sf-heading-font)" }}
      >
        Your cart
      </h1>

      {items.length === 0 ? (
        <div className="mt-10 text-center">
          <p style={{ color: "var(--sf-muted)" }}>Your cart is empty.</p>
          <Link
            href={`/s/${slug}#products`}
            className="mt-5 inline-block px-7 py-3 font-bold"
            style={{
              background: "var(--sf-primary)",
              color: "var(--sf-primary-text)",
              borderRadius: "var(--sf-radius)",
            }}
          >
            Browse products
          </Link>
        </div>
      ) : (
        <>
          <div className="mt-8 space-y-4">
            {items.map((i) => (
              <div
                key={i.productId}
                className="flex items-center gap-4 border p-4"
                style={{
                  background: "var(--sf-surface)",
                  borderColor: "var(--sf-border)",
                  borderRadius: "var(--sf-radius)",
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={i.imageUrl}
                  alt={i.name}
                  className="h-16 w-16 object-cover"
                  style={{ borderRadius: "var(--sf-radius)" }}
                />
                <div className="flex-1">
                  <p className="font-semibold">{i.name}</p>
                  <p className="text-sm font-bold" style={{ color: "var(--sf-primary)" }}>
                    {formatMoney(i.price)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => updateQty(slug, i.productId, i.qty - 1)}
                    className="h-8 w-8 rounded-full border font-bold"
                    style={{ borderColor: "var(--sf-border)" }}
                  >
                    −
                  </button>
                  <span className="w-6 text-center font-semibold">{i.qty}</span>
                  <button
                    onClick={() => updateQty(slug, i.productId, i.qty + 1)}
                    className="h-8 w-8 rounded-full border font-bold"
                    style={{ borderColor: "var(--sf-border)" }}
                  >
                    +
                  </button>
                </div>
                <button
                  onClick={() => removeFromCart(slug, i.productId)}
                  className="ml-2 text-sm opacity-50 hover:opacity-100"
                  aria-label={`Remove ${i.name}`}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>

          <div
            className="mt-8 flex items-center justify-between border-t pt-6"
            style={{ borderColor: "var(--sf-border)" }}
          >
            <p className="text-lg font-bold">Total: {formatMoney(total)}</p>
            <Link
              href={`/s/${slug}/checkout`}
              className="px-8 py-3.5 font-bold"
              style={{
                background: "var(--sf-primary)",
                color: "var(--sf-primary-text)",
                borderRadius: "var(--sf-radius)",
              }}
            >
              Checkout →
            </Link>
          </div>
        </>
      )}
    </main>
  );
}
