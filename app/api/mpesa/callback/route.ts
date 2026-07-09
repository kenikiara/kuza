import { NextResponse } from "next/server";
import { db } from "@/lib/db";

// Daraja STK Push result callback. Safaricom POSTs here after the customer
// approves or cancels the prompt on their phone.
export async function POST(req: Request) {
  const url = new URL(req.url);
  const orderId = url.searchParams.get("order");
  const body = await req.json().catch(() => null);
  const cb = body?.Body?.stkCallback;
  if (!orderId || !cb) return NextResponse.json({ ok: true });

  const order = await db.order.findUnique({ where: { id: orderId } });
  if (!order) return NextResponse.json({ ok: true });

  if (cb.ResultCode === 0) {
    const items: { Name: string; Value?: string | number }[] =
      cb.CallbackMetadata?.Item || [];
    const receipt =
      items.find((i) => i.Name === "MpesaReceiptNumber")?.Value || "";
    await db.order.update({
      where: { id: orderId },
      data: {
        status: "paid",
        mpesaRef: String(receipt),
        receiptNumber: `RCP-${Date.now().toString(36).toUpperCase()}`,
      },
    });
  } else {
    await db.order.update({
      where: { id: orderId },
      data: { status: "failed" },
    });
  }
  return NextResponse.json({ ok: true });
}
