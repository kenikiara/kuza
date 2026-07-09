import { db } from "@/lib/db";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const site = await db.site.findUnique({
    where: { slug },
    include: { products: { where: { active: true } } },
  });
  if (!site) return new Response("Not found", { status: 404 });

  const origin = process.env.APP_URL || new URL(req.url).origin;
  const base = `${origin}/s/${slug}`;
  const urls = [
    `<url><loc>${base}</loc><changefreq>daily</changefreq><priority>1.0</priority></url>`,
    ...site.products.map(
      (p) =>
        `<url><loc>${base}/p/${p.slug}</loc><changefreq>weekly</changefreq><priority>0.8</priority></url>`
    ),
  ].join("\n");

  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`,
    { headers: { "content-type": "application/xml" } }
  );
}
