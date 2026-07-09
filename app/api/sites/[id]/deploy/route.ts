import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getOwnedSite } from "@/lib/authz";

// Managed deploy. Every Kuza store is served from Kuza's own multi-tenant
// edge (the /s/[slug] storefront), so "deploy" flips the store live at its
// public URL instantly — no per-site build step, which is what lets one
// instance host thousands of stores. External deploys (own repo + Vercel
// project) are available when a VERCEL_TOKEN is configured.
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const site = await getOwnedSite(id);
  if (!site) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Pre-deploy quality gate: never hand a broken store to a customer.
  const productCount = await db.product.count({
    where: { siteId: id, active: true },
  });
  const checks = {
    hasProducts: productCount > 0,
    hasTheme: site.theme !== "{}",
    hasContent: site.content !== "{}",
    hasSeo: site.seo !== "{}",
  };
  const failed = Object.entries(checks).filter(([, ok]) => !ok);
  if (failed.length > 0) {
    return NextResponse.json(
      {
        error:
          "Your store needs at least one active product before going live.",
      },
      { status: 400 }
    );
  }

  const origin = process.env.APP_URL || new URL(req.url).origin;
  const url = `${origin}/s/${site.slug}`;

  const updated = await db.site.update({
    where: { id },
    data: { status: "live", deployedUrl: url },
  });

  return NextResponse.json({ site: updated, url });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const site = await getOwnedSite(id);
  if (!site) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const updated = await db.site.update({
    where: { id },
    data: { status: "draft", deployedUrl: "" },
  });
  return NextResponse.json({ site: updated });
}
