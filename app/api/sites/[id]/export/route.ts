import { db } from "@/lib/db";
import { getOwnedSite } from "@/lib/authz";
import { renderStaticSite } from "@/lib/staticExport";
import { parseJson } from "@/lib/types";
import type { Content, Seo, Theme } from "@/lib/types";
import JSZip from "jszip";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const site = await getOwnedSite(id);
  if (!site) return new Response("Not found", { status: 404 });

  const theme = parseJson<Theme | null>(site.theme, null);
  const content = parseJson<Content | null>(site.content, null);
  const seo = parseJson<Seo | null>(site.seo, null);
  if (!theme || !content || !seo) {
    return new Response("Site not ready", { status: 400 });
  }

  const products = await db.product.findMany({
    where: { siteId: id, active: true },
    orderBy: { createdAt: "asc" },
  });

  const files = renderStaticSite({
    name: site.name,
    slug: site.slug,
    city: site.city,
    whatsapp: site.whatsapp,
    currency: site.currency,
    theme,
    content,
    seo,
    products,
  });

  const zip = new JSZip();
  for (const [name, body] of Object.entries(files)) zip.file(name, body);
  const blob = await zip.generateAsync({ type: "nodebuffer" });

  return new Response(new Uint8Array(blob), {
    headers: {
      "content-type": "application/zip",
      "content-disposition": `attachment; filename="${site.slug}-website.zip"`,
    },
  });
}
