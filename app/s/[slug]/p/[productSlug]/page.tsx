import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { parseJson } from "@/lib/types";
import type { Theme } from "@/lib/types";
import { formatMoney } from "@/lib/format";
import AddToCart from "@/components/storefront/AddToCart";

async function load(slug: string, productSlug: string) {
  const site = await db.site.findUnique({ where: { slug } });
  if (!site) return null;
  const product = await db.product.findUnique({
    where: { siteId_slug: { siteId: site.id, slug: productSlug } },
  });
  if (!product || !product.active) return null;
  return { site, product };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; productSlug: string }>;
}): Promise<Metadata> {
  const { slug, productSlug } = await params;
  const data = await load(slug, productSlug);
  if (!data) return {};
  return {
    title: data.product.metaTitle || data.product.name,
    description: data.product.metaDesc || data.product.description,
    openGraph: {
      title: data.product.metaTitle || data.product.name,
      description: data.product.metaDesc,
    },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string; productSlug: string }>;
}) {
  const { slug, productSlug } = await params;
  const data = await load(slug, productSlug);
  if (!data) notFound();
  const { site, product } = data;
  const theme = parseJson<Theme | null>(site.theme, null);
  if (!theme) notFound();
  const c = theme.colors;

  const related = await db.product.findMany({
    where: { siteId: site.id, active: true, id: { not: product.id } },
    take: 4,
  });

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    image: product.imageUrl.startsWith("data:") ? undefined : product.imageUrl,
    offers: {
      "@type": "Offer",
      priceCurrency: site.currency,
      price: (product.price / 100).toFixed(2),
      availability:
        product.stock > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
    },
  };

  return (
    <main className="mx-auto max-w-6xl px-5 py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <nav className="mb-6 text-sm" style={{ color: c.muted }}>
        <Link href={`/s/${slug}`} className="hover:underline">
          Home
        </Link>{" "}
        / <span>{product.name}</span>
      </nav>

      <div className="grid gap-10 md:grid-cols-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={product.imageUrl}
          alt={product.altText || product.name}
          className="w-full"
          style={{ borderRadius: theme.radius }}
        />
        <div>
          {product.category && (
            <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: c.accent }}>
              {product.category}
            </p>
          )}
          <h1
            className="mt-2 text-3xl font-black tracking-tight md:text-4xl"
            style={{ fontFamily: theme.fonts.heading }}
          >
            {product.name}
          </h1>
          <p className="mt-4 text-2xl font-bold" style={{ color: c.primary }}>
            {formatMoney(product.price, site.currency)}
          </p>
          <p className="mt-5 leading-relaxed" style={{ color: c.muted }}>
            {product.description}
          </p>
          <p className="mt-3 text-sm" style={{ color: c.muted }}>
            {product.stock > 0 ? `✓ In stock (${product.stock} available)` : "Out of stock"}
          </p>
          <div className="mt-8">
            {product.stock > 0 && (
              <AddToCart
                slug={slug}
                product={{
                  id: product.id,
                  name: product.name,
                  price: product.price,
                  imageUrl: product.imageUrl,
                }}
              />
            )}
          </div>
          <div
            className="mt-8 space-y-2 border-t pt-6 text-sm"
            style={{ borderColor: c.border, color: c.muted }}
          >
            <p>📱 Pay securely with M-Pesa at checkout</p>
            {site.city && <p>🚚 Fast delivery in {site.city} & countrywide</p>}
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="text-xl font-bold" style={{ fontFamily: theme.fonts.heading }}>
            You may also like
          </h2>
          <div className="mt-5 grid grid-cols-2 gap-5 md:grid-cols-4">
            {related.map((p) => (
              <Link
                key={p.id}
                href={`/s/${slug}/p/${p.slug}`}
                className="overflow-hidden border transition hover:-translate-y-0.5"
                style={{
                  background: c.surface,
                  borderColor: c.border,
                  borderRadius: theme.radius,
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.imageUrl} alt={p.altText || p.name} loading="lazy" className="aspect-square w-full object-cover" />
                <div className="p-3">
                  <h3 className="text-sm font-semibold">{p.name}</h3>
                  <p className="mt-1 text-sm font-bold" style={{ color: c.primary }}>
                    {formatMoney(p.price, site.currency)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
