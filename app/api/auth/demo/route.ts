import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { setSessionCookie } from "@/lib/session";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const email = String(body?.email || "").trim().toLowerCase();
  const name = String(body?.name || "").trim();
  if (!email.includes("@") || !name) {
    return NextResponse.json(
      { error: "Please enter your name and a valid email." },
      { status: 400 }
    );
  }
  const user = await db.user.upsert({
    where: { email },
    update: { name },
    create: { email, name },
  });
  await setSessionCookie(user.id);
  return NextResponse.json({ ok: true });
}
