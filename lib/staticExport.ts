// cPanel export path: renders the storefront to plain, self-contained HTML
// files (with SEO meta, JSON-LD, sitemap and robots.txt) plus a numbered,
// plain-language upload guide for common Kenyan hosts. Static exports take
// orders via WhatsApp since there is no server on shared hosting.

import type { Content, Seo, Theme } from "./types";
import { formatMoney } from "./format";

type ExportProduct = {
  name: string;
  slug: string;
  description: string;
  price: number;
  imageUrl: string;
  category: string;
  metaTitle: string;
  metaDesc: string;
  altText: string;
};

type ExportSite = {
  name: string;
  slug: string;
  city: string;
  whatsapp: string;
  currency: string;
  theme: Theme;
  content: Content;
  seo: Seo;
  products: ExportProduct[];
};

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function waLink(site: ExportSite, text: string): string {
  const num = site.whatsapp.replace(/[\s\-+]/g, "").replace(/^0/, "254");
  return `https://wa.me/${num || ""}?text=${encodeURIComponent(text)}`;
}

function css(t: Theme): string {
  const c = t.colors;
  return `*{margin:0;padding:0;box-sizing:border-box}
body{background:${c.bg};color:${c.text};font-family:${t.fonts.body};line-height:1.6}
h1,h2,h3{font-family:${t.fonts.heading}}
a{color:inherit;text-decoration:none}
.wrap{max-width:1100px;margin:0 auto;padding:0 20px}
.announce{background:${c.primary};color:${c.primaryText};text-align:center;padding:8px;font-size:14px}
header{border-bottom:1px solid ${c.border};padding:16px 0}
header .wrap{display:flex;justify-content:space-between;align-items:center}
.logo{font-family:${t.fonts.heading};font-weight:bold;font-size:22px}
nav a{margin-left:20px;font-size:14px;color:${c.muted}}
.hero{padding:80px 0;text-align:center}
.hero h1{font-size:44px;line-height:1.15;max-width:700px;margin:0 auto}
.hero p{max-width:560px;margin:18px auto 0;color:${c.muted};font-size:18px}
.btn{display:inline-block;background:${c.primary};color:${c.primaryText};padding:14px 32px;border-radius:${t.radius};font-weight:bold;margin-top:28px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:24px;padding:40px 0}
.card{background:${c.surface};border:1px solid ${c.border};border-radius:${t.radius};overflow:hidden}
.card img{width:100%;aspect-ratio:1;object-fit:cover;display:block}
.card .pad{padding:16px}
.card h3{font-size:16px}
.card .price{color:${c.primary};font-weight:bold;margin-top:6px}
.features{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:24px;padding:50px 0}
.feature{background:${c.surface};border:1px solid ${c.border};border-radius:${t.radius};padding:24px}
.feature h3{color:${c.primary};font-size:16px;margin-bottom:8px}
.about{padding:50px 0;max-width:700px}
.about p{color:${c.muted};margin-top:12px}
blockquote{background:${c.surface};border-left:4px solid ${c.accent};padding:24px;margin:40px 0;border-radius:${t.radius};font-style:italic}
footer{border-top:1px solid ${c.border};padding:32px 0;color:${c.muted};font-size:14px;text-align:center;margin-top:40px}
.pd{display:grid;grid-template-columns:1fr 1fr;gap:40px;padding:60px 0}
.pd img{width:100%;border-radius:${t.radius}}
@media(max-width:700px){.pd{grid-template-columns:1fr}.hero h1{font-size:32px}}`;
}

function page(site: ExportSite, title: string, desc: string, body: string, jsonLd?: object): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta name="robots" content="index,follow">
<style>${css(site.theme)}</style>
${jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>` : ""}
</head>
<body>
${site.content.announcement ? `<div class="announce">${esc(site.content.announcement)}</div>` : ""}
<header><div class="wrap"><a href="index.html" class="logo">${esc(site.name)}</a><nav><a href="index.html">Home</a><a href="index.html#products">Products</a>${site.whatsapp ? `<a href="${waLink(site, `Hi ${site.name}!`)}">WhatsApp</a>` : ""}</nav></div></header>
${body}
<footer><div class="wrap">${esc(site.content.footerTagline)} · Built with Kuza</div></footer>
</body>
</html>`;
}

export function renderStaticSite(site: ExportSite): Record<string, string> {
  const files: Record<string, string> = {};
  const c = site.content;

  const productCards = site.products
    .map(
      (p) => `<a class="card" href="p-${p.slug}.html">
<img src="${p.imageUrl}" alt="${esc(p.altText)}" loading="lazy">
<div class="pad"><h3>${esc(p.name)}</h3><div class="price">${formatMoney(p.price, site.currency)}</div></div></a>`
    )
    .join("\n");

  const homeBody = `
<section class="hero"><div class="wrap">
<h1>${esc(c.hero.headline)}</h1>
<p>${esc(c.hero.sub)}</p>
<a class="btn" href="#products">${esc(c.hero.cta)}</a>
</div></section>
<section id="products"><div class="wrap"><h2>Our products</h2><div class="grid">${productCards}</div></div></section>
<section><div class="wrap"><div class="features">${c.features
    .map((f) => `<div class="feature"><h3>${esc(f.title)}</h3><p>${esc(f.body)}</p></div>`)
    .join("")}</div></div></section>
<section class="about"><div class="wrap"><h2>${esc(c.about.title)}</h2><p>${esc(c.about.body)}</p>
${c.testimonial ? `<blockquote>“${esc(c.testimonial.quote)}”<br><small>— ${esc(c.testimonial.author)}</small></blockquote>` : ""}
</div></section>`;

  files["index.html"] = page(site, site.seo.title, site.seo.description, homeBody, {
    "@context": "https://schema.org",
    "@type": "Store",
    name: site.name,
    description: site.seo.description,
    address: site.city
      ? { "@type": "PostalAddress", addressLocality: site.city, addressCountry: "KE" }
      : undefined,
  });

  for (const p of site.products) {
    const orderText = `Hi ${site.name}! I'd like to order: ${p.name} (${formatMoney(p.price, site.currency)})`;
    const body = `
<section><div class="wrap"><div class="pd">
<img src="${p.imageUrl}" alt="${esc(p.altText)}">
<div>
<h1>${esc(p.name)}</h1>
<div class="price" style="font-size:24px;font-weight:bold;margin:12px 0">${formatMoney(p.price, site.currency)}</div>
<p style="color:inherit;opacity:.75">${esc(p.description)}</p>
<a class="btn" href="${site.whatsapp ? waLink(site, orderText) : "index.html"}">Order on WhatsApp</a>
</div></div></div></section>`;
    files[`p-${p.slug}.html`] = page(site, p.metaTitle, p.metaDesc, body, {
      "@context": "https://schema.org",
      "@type": "Product",
      name: p.name,
      description: p.description,
      offers: {
        "@type": "Offer",
        priceCurrency: site.currency,
        price: (p.price / 100).toFixed(2),
        availability: "https://schema.org/InStock",
      },
    });
  }

  files["sitemap.xml"] = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
<url><loc>https://YOURDOMAIN/index.html</loc></url>
${site.products.map((p) => `<url><loc>https://YOURDOMAIN/p-${p.slug}.html</loc></url>`).join("\n")}
</urlset>`;

  files["robots.txt"] = `User-agent: *\nAllow: /\nSitemap: https://YOURDOMAIN/sitemap.xml`;

  files["HOW-TO-UPLOAD.txt"] = `HOW TO PUT ${site.name.toUpperCase()} ONLINE (cPanel hosting)
================================================================

This works with Truehost, HostPinnacle, Safaricom hosting and any
other host that gives you cPanel.

1. Log in to your hosting account and open "cPanel".
2. Find and click "File Manager".
3. Open the folder called "public_html".
   (If you see old files inside, you can delete them or ask your host.)
4. Click "Upload" at the top, and upload the ZIP file you downloaded
   from Kuza.
5. Back in File Manager, right-click the ZIP file and choose "Extract".
6. Make sure index.html is directly inside public_html
   (not inside another folder). If it ended up in a folder, select all
   the files inside that folder and use "Move" to move them to
   public_html.
7. Open your domain in a browser — your store is live!

One more thing for Google:
8. Open sitemap.xml and robots.txt in the File Manager editor and
   replace "YOURDOMAIN" with your real domain name (e.g. mystore.co.ke).

Orders on this version arrive on your WhatsApp (${site.whatsapp || "add your WhatsApp number in Kuza settings first!"}).
For M-Pesa STK-push checkout, use Kuza's managed hosting instead —
it's one click in your dashboard.

Need help? Reply to any Kuza email and a human will assist.
`;

  return files;
}
