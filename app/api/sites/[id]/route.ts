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
  return NextResponse.json({ site });
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const site = await getOwnedSite(id);
  if (!site) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await req.json().catch(() => ({}));
  const data: Record<string, string> = {};
  if (typeof body.name === "string" && body.name.trim()) data.name = body.name.trim();
  if (typeof body.whatsapp === "string") data.whatsapp = body.whatsapp.trim();
  if (typeof body.city === "string") data.city = body.city.trim();
  if (typeof body.payments === "string") data.payments = body.payments;
  if (typeof body.seo === "string") data.seo = body.seo;

  const updated = await db.site.update({ where: { id }, data });
  return NextResponse.json({ site: updated });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const site = await getOwnedSite(id);
  if (!site) return NextResponse.json({ error: "Not found" }, { status: 404 });
  await db.site.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
