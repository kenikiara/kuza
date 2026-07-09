import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getOwnedSite } from "@/lib/authz";
import { slugify } from "@/lib/format";
import { productImage } from "@/lib/productImage";
import { parseJson } from "@/lib/types";
import type { Theme } from "@/lib/types";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const site = await getOwnedSite(id);
  if (!site) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const products = await db.product.findMany({
    where: { siteId: id },
    orderBy: { createdAt: "asc" },
  });
  return NextResponse.json({ products });
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const site = await getOwnedSite(id);
  if (!site) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await req.json().catch(() => ({}));
  const name = String(body?.name || "").trim();
  const price = Math.round(Number(body?.price || 0));
  if (!name || !(price > 0)) {
    return NextResponse.json(
      { error: "A product needs a name and a price." },
      { status: 400 }
    );
  }

  const theme = parseJson<Theme | null>(site.theme, null);
  const base = slugify(name);
  let slug = base;
  for (
    let i = 2;
    await db.product.findUnique({ where: { siteId_slug: { siteId: id, slug } } });
    i++
  ) {
    slug = `${base}-${i}`;
  }

  const description = String(body?.description || "").trim();
  const product = await db.product.create({
    data: {
      siteId: id,
      name,
      slug,
      description,
      price,
      category: String(body?.category || "").trim(),
      stock: Math.max(0, Math.round(Number(body?.stock ?? 10))),
      imageUrl:
        String(body?.imageUrl || "").trim() ||
        (theme
          ? productImage(name, theme.colors.primary, theme.colors.bg, theme.colors.accent)
          : ""),
      // SEO pass — mandatory for every product
      metaTitle: `${name} | ${site.name}`,
      metaDesc: `${description || name} Order online from ${site.name} — pay with M-Pesa.`.slice(0, 158),
      altText: `${name} from ${site.name}`,
    },
  });
  return NextResponse.json({ product });
}
