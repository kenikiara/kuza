import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { stkPush } from "@/lib/mpesa";
import { parseJson } from "@/lib/types";
import type { CartItem, PaymentsConfig } from "@/lib/types";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const site = await db.site.findUnique({ where: { slug } });
  if (!site) return NextResponse.json({ error: "Store not found" }, { status: 404 });

  const body = await req.json().catch(() => ({}));
  const customerName = String(body?.name || "").trim();
  const phone = String(body?.phone || "").trim();
  const address = String(body?.address || "").trim();
  const method = body?.method === "cod" ? "cod" : "mpesa";
  const items: CartItem[] = Array.isArray(body?.items) ? body.items : [];

  if (!customerName || !phone || items.length === 0) {
    return NextResponse.json(
      { error: "Please fill in your name, phone number and cart." },
      { status: 400 }
    );
  }

  // Re-price everything server-side — never trust the client's totals.
  const ids = items.map((i) => String(i.productId));
  const products = await db.product.findMany({
    where: { id: { in: ids }, siteId: site.id, active: true },
  });
  const verified = items
    .map((i) => {
      const p = products.find((x) => x.id === i.productId);
      if (!p) return null;
      const qty = Math.max(1, Math.min(99, Math.round(Number(i.qty) || 1)));
      return { productId: p.id, name: p.name, price: p.price, qty };
    })
    .filter(Boolean) as { productId: string; name: string; price: number; qty: number }[];

  if (verified.length === 0) {
    return NextResponse.json(
      { error: "Those products are no longer available." },
      { status: 400 }
    );
  }
  const total = verified.reduce((sum, i) => sum + i.price * i.qty, 0);

  const order = await db.order.create({
    data: {
      siteId: site.id,
      customerName,
      phone,
      email: String(body?.email || "").trim(),
      address,
      items: JSON.stringify(verified),
      total,
      status: method === "cod" ? "pending" : "pending",
      paymentMethod: method,
      kraPin: String(body?.kraPin || "").trim(),
    },
  });

  if (method === "mpesa") {
    const payments = parseJson<PaymentsConfig>(site.payments, {});
    try {
      const result = await stkPush({
        orderId: order.id,
        phone,
        amount: total / 100,
        shortcode: payments.mpesa?.shortcode || "",
        accountRef: site.slug.toUpperCase(),
      });
      return NextResponse.json({
        orderId: order.id,
        payment: result.mode,
        message:
          result.mode === "live"
            ? "Check your phone — an M-Pesa prompt has been sent."
            : "Demo mode: your payment will confirm automatically in a few seconds.",
      });
    } catch {
      await db.order.update({
        where: { id: order.id },
        data: { status: "failed" },
      });
      return NextResponse.json(
        { error: "We couldn't reach M-Pesa. Please try again in a moment." },
        { status: 502 }
      );
    }
  }

  return NextResponse.json({
    orderId: order.id,
    payment: "cod",
    message: "Order placed! Pay on delivery.",
  });
}
