import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getOwnedSite } from "@/lib/authz";
import { applyEdit } from "@/lib/edits";
import { parseJson } from "@/lib/types";
import type { Content, Theme } from "@/lib/types";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const site = await getOwnedSite(id);
  if (!site) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await req.json().catch(() => ({}));
  const request = String(body?.request || "").trim();
  if (!request) {
    return NextResponse.json({ error: "Tell me what to change." }, { status: 400 });
  }

  const theme = parseJson<Theme | null>(site.theme, null);
  const content = parseJson<Content | null>(site.content, null);
  if (!theme || !content) {
    return NextResponse.json({ error: "This site isn't ready yet." }, { status: 400 });
  }

  const result = await applyEdit(request, theme, content);

  if (result.ok) {
    await db.site.update({
      where: { id },
      data: {
        theme: JSON.stringify(result.theme),
        content: JSON.stringify(result.content),
      },
    });
    await db.editLog.create({
      data: { siteId: id, request, summary: result.summary },
    });
  }

  return NextResponse.json({ ok: result.ok, summary: result.summary });
}
