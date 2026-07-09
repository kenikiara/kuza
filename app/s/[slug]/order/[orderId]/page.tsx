"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";
import { formatMoney } from "@/lib/format";

type OrderStatus = {
  status: string;
  total: number;
  receiptNumber: string;
  mpesaRef: string;
};

export default function OrderStatusPage({
  params,
}: {
  params: Promise<{ slug: string; orderId: string }>;
}) {
  const { slug, orderId } = use(params);
  const [order, setOrder] = useState<OrderStatus | null>(null);

  useEffect(() => {
    let active = true;
    async function poll() {
      const res = await fetch(`/api/storefront/${slug}/orders/${orderId}`);
      if (!active) return;
      if (res.ok) {
        const data = await res.json();
        setOrder(data);
        if (data.status === "pending") setTimeout(poll, 2500);
      }
    }
    poll();
    return () => {
      active = false;
    };
  }, [slug, orderId]);

  const status = order?.status || "pending";

  return (
    <main className="mx-auto max-w-md px-5 py-20 text-center">
      {status === "pending" && (
        <>
          <div className="animate-pulse-soft mx-auto flex h-20 w-20 items-center justify-center rounded-full text-4xl"
            style={{ background: "var(--sf-surface)" }}>
            📱
          </div>
          <h1 className="mt-6 text-2xl font-black" style={{ fontFamily: "var(--sf-heading-font)" }}>
            Check your phone
          </h1>
          <p className="mt-3" style={{ color: "var(--sf-muted)" }}>
            We've sent an M-Pesa prompt to your phone. Enter your PIN to
            complete the payment — this page will update automatically.
          </p>
        </>
      )}
      {status === "paid" && (
        <>
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-green-100 text-4xl">
            ✅
          </div>
          <h1 className="mt-6 text-2xl font-black" style={{ fontFamily: "var(--sf-heading-font)" }}>
            Payment received!
          </h1>
          <p className="mt-3" style={{ color: "var(--sf-muted)" }}>
            Thank you — your order of {order && formatMoney(order.total)} is
            confirmed and being prepared.
          </p>
          {order?.mpesaRef && (
            <p className="mt-2 text-sm" style={{ color: "var(--sf-muted)" }}>
              M-Pesa ref: <b>{order.mpesaRef}</b>
              {order.receiptNumber && (
                <>
                  {" "}· Receipt: <b>{order.receiptNumber}</b>
                </>
              )}
            </p>
          )}
        </>
      )}
      {status === "failed" && (
        <>
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-red-100 text-4xl">
            ⚠️
          </div>
          <h1 className="mt-6 text-2xl font-black" style={{ fontFamily: "var(--sf-heading-font)" }}>
            Payment didn't go through
          </h1>
          <p className="mt-3" style={{ color: "var(--sf-muted)" }}>
            No worries — nothing was charged. You can try again any time.
          </p>
        </>
      )}
      {(status === "fulfilled") && (
        <>
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-green-100 text-4xl">
            📦
          </div>
          <h1 className="mt-6 text-2xl font-black" style={{ fontFamily: "var(--sf-heading-font)" }}>
            Order fulfilled
          </h1>
        </>
      )}

      <Link
        href={`/s/${slug}`}
        className="mt-10 inline-block px-7 py-3 font-bold"
        style={{
          background: "var(--sf-primary)",
          color: "var(--sf-primary-text)",
          borderRadius: "var(--sf-radius)",
        }}
      >
        Back to store
      </Link>
    </main>
  );
}
