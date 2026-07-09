import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { parseJson } from "@/lib/types";
import type { Content, Theme } from "@/lib/types";
import CartLink from "@/components/storefront/CartLink";

export default async function StorefrontLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const site = await db.site.findUnique({ where: { slug } });
  if (!site) notFound();

  const theme = parseJson<Theme | null>(site.theme, null);
  const content = parseJson<Content | null>(site.content, null);
  if (!theme || !content) notFound();
  const c = theme.colors;

  const waNumber = site.whatsapp.replace(/[\s\-+]/g, "").replace(/^0/, "254");

  return (
    <div
      className="flex min-h-screen flex-col"
      style={
        {
          background: c.bg,
          color: c.text,
          fontFamily: theme.fonts.body,
          "--sf-bg": c.bg,
          "--sf-surface": c.surface,
          "--sf-text": c.text,
          "--sf-muted": c.muted,
          "--sf-primary": c.primary,
          "--sf-primary-text": c.primaryText,
          "--sf-accent": c.accent,
          "--sf-border": c.border,
          "--sf-radius": theme.radius,
          "--sf-heading-font": theme.fonts.heading,
        } as React.CSSProperties
      }
    >
      {site.status !== "live" && (
        <div className="bg-amber-400 px-4 py-1.5 text-center text-xs font-semibold text-amber-950">
          Preview — this store hasn't been published yet
        </div>
      )}
      {content.announcement && (
        <div
          className="px-4 py-2 text-center text-sm font-medium"
          style={{ background: c.primary, color: c.primaryText }}
        >
          {content.announcement}
        </div>
      )}
      <header
        className="sticky top-0 z-40 border-b backdrop-blur"
        style={{ borderColor: c.border, background: `${c.bg}ee` }}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <Link
            href={`/s/${slug}`}
            className="text-xl font-bold tracking-tight"
            style={{ fontFamily: theme.fonts.heading }}
          >
            {site.name}
          </Link>
          <nav className="flex items-center gap-6 text-sm">
            <Link href={`/s/${slug}`} className="hidden font-medium opacity-75 hover:opacity-100 sm:block">
              Home
            </Link>
            <Link href={`/s/${slug}#products`} className="hidden font-medium opacity-75 hover:opacity-100 sm:block">
              Shop
            </Link>
            <CartLink slug={slug} />
          </nav>
        </div>
      </header>

      <div className="flex-1">{children}</div>

      {waNumber && (
        <a
          href={`https://wa.me/${waNumber}?text=${encodeURIComponent(`Hi ${site.name}!`)}`}
          target="_blank"
          className="fixed bottom-5 right-5 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-2xl shadow-lg transition hover:scale-105"
          aria-label="Chat on WhatsApp"
        >
          <svg viewBox="0 0 32 32" width="28" height="28" fill="#fff">
            <path d="M16 3C9.4 3 4 8.4 4 15c0 2.1.6 4.2 1.7 6L4 29l8.2-1.6c1.7.9 3.6 1.4 5.8 1.4 6.6 0 12-5.4 12-12S22.6 3 16 3zm0 22c-1.8 0-3.5-.5-5-1.3l-.4-.2-4.9 1 1-4.7-.2-.4C5.6 18 5 16.5 5 15 5 9 9.9 4 16 4s11 5 11 11-4.9 10-11 10zm5.5-7.5c-.3-.2-1.8-.9-2-1-.3-.1-.5-.2-.7.2-.2.3-.8 1-.9 1.1-.2.2-.3.2-.6.1-.3-.2-1.3-.5-2.4-1.5-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6l.5-.5c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5s-.7-1.7-1-2.3c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.2.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.3-.7.3-1.3.2-1.4-.1-.1-.3-.2-.6-.3z" />
          </svg>
        </a>
      )}

      <footer
        className="mt-16 border-t px-5 py-10 text-center text-sm"
        style={{ borderColor: c.border, color: c.muted }}
      >
        <p style={{ fontFamily: theme.fonts.heading }} className="text-base font-semibold">
          {site.name}
        </p>
        <p className="mt-1">{content.footerTagline}</p>
        <p className="mt-4 text-xs opacity-60">
          Powered by <Link href="/" className="underline">Kuza</Link> · Made by{" "}
          <a
            href="https://kendesigners.com"
            target="_blank"
            className="underline"
          >
            kendesigners.com
          </a>
        </p>
      </footer>
    </div>
  );
}
