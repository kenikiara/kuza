import { NextResponse } from "next/server";
import { db } from "@/lib/db";

// Public order-status endpoint used by the customer's "waiting for M-Pesa"
// screen. Returns only non-sensitive fields.
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string; orderId: string }> }
) {
  const { slug, orderId } = await params;
  const site = await db.site.findUnique({ where: { slug } });
  if (!site) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const order = await db.order.findUnique({ where: { id: orderId } });
  if (!order || order.siteId !== site.id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json({
    status: order.status,
    total: order.total,
    receiptNumber: order.receiptNumber,
    mpesaRef: order.mpesaRef,
  });
}
