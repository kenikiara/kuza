import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { generateSite } from "@/lib/generate";
import { slugify } from "@/lib/format";
import type { Interview } from "@/lib/types";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

  const body = await req.json().catch(() => null);
  const businessName = String(body?.businessName || "").trim();
  const description = String(body?.description || "").trim();
  if (businessName.length < 2 || description.length < 3) {
    return NextResponse.json(
      { error: "Please tell us your business name and what you sell." },
      { status: 400 }
    );
  }

  const interview: Interview = {
    mode: body.mode === "image" ? "image" : "text",
    businessName,
    description,
    category: String(body?.category || "general"),
    city: String(body?.city || "").trim(),
    whatsapp: String(body?.whatsapp || "").trim(),
    wantMpesa: body?.wantMpesa !== false,
    hasDomain: !!body?.hasDomain,
    palette: Array.isArray(body?.palette)
      ? body.palette.filter((c: unknown) => typeof c === "string" && /^#[0-9a-f]{3,8}$/i.test(c as string)).slice(0, 8)
      : undefined,
  };

  // unique slug
  const base = slugify(businessName);
  let slug = base;
  for (let i = 2; await db.site.findUnique({ where: { slug } }); i++) {
    slug = `${base}-${i}`;
  }

  const generated = await generateSite(interview);

  const site = await db.site.create({
    data: {
      ownerId: user.id,
      name: businessName,
      slug,
      status: "draft",
      city: interview.city,
      whatsapp: interview.whatsapp,
      interview: JSON.stringify(interview),
      theme: JSON.stringify(generated.theme),
      content: JSON.stringify(generated.content),
      seo: JSON.stringify(generated.seo),
      payments: JSON.stringify(
        interview.wantMpesa ? { mpesa: { type: "till", shortcode: "" } } : {}
      ),
      products: { create: generated.products },
    },
  });

  return NextResponse.json({ id: site.id, slug: site.slug });
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const sites = await db.site.findMany({
    where: { ownerId: user.id },
    orderBy: { updatedAt: "desc" },
    select: { id: true, name: true, slug: true, status: true, updatedAt: true },
  });
  return NextResponse.json({ sites });
}
