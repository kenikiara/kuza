import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getOwnedSite } from "@/lib/authz";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const site = await getOwnedSite(id);
  if (!site) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const orders = await db.order.findMany({
    where: { siteId: id },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ orders });
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const site = await getOwnedSite(id);
  if (!site) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await req.json().catch(() => ({}));
  const orderId = String(body?.orderId || "");
  const status = String(body?.status || "");
  if (!["pending", "paid", "failed", "fulfilled"].includes(status)) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }
  const order = await db.order.findUnique({ where: { id: orderId } });
  if (!order || order.siteId !== id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const updated = await db.order.update({
    where: { id: orderId },
    data: { status },
  });
  return NextResponse.json({ order: updated });
}
