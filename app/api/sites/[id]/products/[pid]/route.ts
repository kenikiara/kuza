import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getOwnedSite } from "@/lib/authz";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string; pid: string }> }
) {
  const { id, pid } = await params;
  const site = await getOwnedSite(id);
  if (!site) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const existing = await db.product.findUnique({ where: { id: pid } });
  if (!existing || existing.siteId !== id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const body = await req.json().catch(() => ({}));
  const data: Record<string, string | number | boolean> = {};
  if (typeof body.name === "string" && body.name.trim()) data.name = body.name.trim();
  if (typeof body.description === "string") data.description = body.description;
  if (body.price != null && Number(body.price) > 0) data.price = Math.round(Number(body.price));
  if (body.stock != null) data.stock = Math.max(0, Math.round(Number(body.stock)));
  if (typeof body.imageUrl === "string") data.imageUrl = body.imageUrl;
  if (typeof body.category === "string") data.category = body.category;
  if (typeof body.active === "boolean") data.active = body.active;

  const product = await db.product.update({ where: { id: pid }, data });
  return NextResponse.json({ product });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string; pid: string }> }
) {
  const { id, pid } = await params;
  const site = await getOwnedSite(id);
  if (!site) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const existing = await db.product.findUnique({ where: { id: pid } });
  if (!existing || existing.siteId !== id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  await db.product.delete({ where: { id: pid } });
  return NextResponse.json({ ok: true });
}
