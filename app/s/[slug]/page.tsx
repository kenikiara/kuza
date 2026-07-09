import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { parseJson } from "@/lib/types";
import type { Content, Seo, Theme } from "@/lib/types";
import { formatMoney } from "@/lib/format";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const site = await db.site.findUnique({ where: { slug } });
  if (!site) return {};
  const seo = parseJson<Seo | null>(site.seo, null);
  return {
    title: seo?.title || site.name,
    description: seo?.description,
    keywords: seo?.keywords,
    openGraph: {
      title: seo?.title || site.name,
      description: seo?.description,
      type: "website",
    },
  };
}

export default async function StorefrontHome({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const site = await db.site.findUnique({
    where: { slug },
    include: {
      products: { where: { active: true }, orderBy: { createdAt: "asc" } },
    },
  });
  if (!site) notFound();

  const theme = parseJson<Theme | null>(site.theme, null);
  const content = parseJson<Content | null>(site.content, null);
  const seo = parseJson<Seo | null>(site.seo, null);
  if (!theme || !content) notFound();
  const c = theme.colors;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Store",
    name: site.name,
    description: seo?.description,
    ...(site.city && {
      address: {
        "@type": "PostalAddress",
        addressLocality: site.city,
        addressCountry: "KE",
      },
    }),
  };

  const split = theme.heroStyle === "split";

  return (
    <main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Hero */}
      <section
        className={`mx-auto max-w-6xl px-5 ${
          split
            ? "grid items-center gap-10 py-16 md:grid-cols-2 md:py-24"
            : theme.heroStyle === "minimal"
              ? "py-16 md:py-20"
              : "py-20 text-center md:py-28"
        }`}
      >
        <div>
          <h1
            className={`font-black leading-tight tracking-tight ${
              theme.heroStyle === "minimal" ? "max-w-2xl text-4xl md:text-5xl" : "text-4xl md:text-6xl"
            } ${!split && theme.heroStyle !== "minimal" ? "mx-auto max-w-3xl" : ""}`}
            style={{ fontFamily: theme.fonts.heading }}
          >
            {content.hero.headline}
          </h1>
          <p
            className={`mt-5 text-lg leading-relaxed ${
              !split && theme.heroStyle !== "minimal" ? "mx-auto max-w-xl" : "max-w-xl"
            }`}
            style={{ color: c.muted }}
          >
            {content.hero.sub}
          </p>
          <a
            href="#products"
            className="mt-8 inline-block px-9 py-4 text-base font-bold transition hover:brightness-110"
            style={{
              background: c.primary,
              color: c.primaryText,
              borderRadius: theme.radius,
            }}
          >
            {content.hero.cta}
          </a>
        </div>
        {split && site.products[0] && (
          <div className="grid grid-cols-2 gap-4">
            {site.products.slice(0, 4).map((p) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={p.id}
                src={p.imageUrl}
                alt={p.altText || p.name}
                className="w-full"
                style={{ borderRadius: theme.radius }}
              />
            ))}
          </div>
        )}
      </section>

      {/* Products */}
      <section id="products" className="mx-auto max-w-6xl px-5 py-10">
        <h2
          className="text-2xl font-bold tracking-tight md:text-3xl"
          style={{ fontFamily: theme.fonts.heading }}
        >
          Our products
        </h2>
        <div className="mt-7 grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">
          {site.products.map((p) => (
            <Link
              key={p.id}
              href={`/s/${slug}/p/${p.slug}`}
              className="group overflow-hidden border transition hover:-translate-y-0.5 hover:shadow-lg"
              style={{
                background: c.surface,
                borderColor: c.border,
                borderRadius: theme.radius,
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={p.imageUrl}
                alt={p.altText || p.name}
                loading="lazy"
                className="aspect-square w-full object-cover transition group-hover:scale-[1.02]"
              />
              <div className="p-4">
                {p.category && (
                  <p className="text-xs font-medium uppercase tracking-wide" style={{ color: c.muted }}>
                    {p.category}
                  </p>
                )}
                <h3 className="mt-0.5 font-semibold leading-snug">{p.name}</h3>
                <p className="mt-1.5 font-bold" style={{ color: c.primary }}>
                  {formatMoney(p.price, site.currency)}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-5 py-12">
        <div className="grid gap-5 md:grid-cols-3">
          {content.features.map((f) => (
            <div
              key={f.title}
              className="border p-6"
              style={{
                background: c.surface,
                borderColor: c.border,
                borderRadius: theme.radius,
              }}
            >
              <h3 className="font-bold" style={{ color: c.primary }}>
                {f.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed" style={{ color: c.muted }}>
                {f.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* About + testimonial */}
      <section className="mx-auto max-w-3xl px-5 py-12">
        <h2
          className="text-2xl font-bold tracking-tight"
          style={{ fontFamily: theme.fonts.heading }}
        >
          {content.about.title}
        </h2>
        <p className="mt-4 leading-relaxed" style={{ color: c.muted }}>
          {content.about.body}
        </p>
        {content.testimonial && (
          <blockquote
            className="mt-10 border-l-4 p-6 italic"
            style={{
              background: c.surface,
              borderColor: c.accent,
              borderRadius: theme.radius,
            }}
          >
            “{content.testimonial.quote}”
            <footer className="mt-3 text-sm not-italic font-semibold" style={{ color: c.muted }}>
              — {content.testimonial.author}
            </footer>
          </blockquote>
        )}
      </section>
    </main>
  );
}
