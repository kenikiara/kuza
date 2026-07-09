# Kuza — AI Ecommerce Store Builder (SaaS)

Kuza takes a non-technical business owner from *"I have an idea"* to a **live, SEO-ready online store with M-Pesa checkout** — with zero code. Built from the spec in [kuza-mega-prompt.md](kuza-mega-prompt.md).

**🚀 Live app:** https://kuza-two.vercel.app · **🌍 Marketing site:** https://kenikiara.github.io/kuza/

## Quick start

```bash
npm install          # also runs prisma generate
npx prisma db push   # creates the local SQLite database
npm run dev          # http://localhost:3000
```

Sign in with **Continue with email** (dev mode), click **+ New store**, answer the interview — your store is generated, previewable and publishable in under a minute. Everything works out of the box with **no API keys**: AI copy falls back to the curated design engine, and M-Pesa checkout runs in simulation mode (payments auto-confirm after ~4s so the full flow is testable).

## What's implemented

| Area | Details |
|---|---|
| **Auth** | Google OAuth (env-gated) + email sign-in for dev. Signed HMAC cookie sessions, 30-day expiry. |
| **Multi-site accounts** | One login owns many stores (agency/white-label ready per the spec). |
| **Interview wizard** | 7 plain-language questions, category picker, M-Pesa + domain questions. |
| **Image-to-website** | Upload a design image → palette extracted client-side (canvas quantization) → confirmed with the user in plain language → drives every design token. With `ANTHROPIC_API_KEY`, Claude vision can deepen this. |
| **Text-to-website** | 6 curated, opinionated design presets (never generic), matched by business category; category-specific hero copy, about, features, testimonial; 6-product starter catalog with branded SVG imagery in KES. |
| **Plain-language editing** | "Make the buttons gold", "change the headline to…", "dark mode", "rounder corners", announcement bar, fonts — rule engine offline, Claude fallback for anything else. Every change confirmed back in one friendly sentence + live preview refresh. |
| **Storefronts** | Multi-tenant at `/s/[slug]`: themed home, product pages, cart (localStorage), checkout, order tracking, WhatsApp floating button, announcement bar. |
| **Payments** | M-Pesa Daraja STK Push (real API when `MPESA_*` env set, simulation otherwise), pay-on-delivery, server-side re-pricing of carts, eTIMS fields (KRA PIN, receipt number) on every order. Owner configures Till/Paybill in the dashboard. |
| **Orders** | Owner dashboard with status management (pending → paid → fulfilled), customer checkout with live payment polling. |
| **SEO (mandatory)** | Per-page meta titles/descriptions, schema.org Store + Product/Offer JSON-LD, per-store `sitemap.xml`, robots.txt, alt text on all imagery, lazy loading, semantic headings. |
| **Deploy — managed** | One click flips the store live on Kuza's multi-tenant edge (no per-site build = scales to thousands of stores on one instance). Pre-deploy quality gate refuses to publish a broken store. |
| **Deploy — cPanel** | Downloads a zip: static HTML of every page with inline SEO/JSON-LD, sitemap, robots.txt and a numbered plain-language upload guide for Truehost/HostPinnacle/Safaricom hosting. Orders arrive via WhatsApp on the static version. |

## Architecture

- **Next.js 15 (App Router) + Tailwind 4 + Prisma.** One deployment serves the SaaS *and* every generated storefront — stores are data (theme/content/SEO JSON + products), not code, so hosting 10,000 stores costs the same as hosting 10.
- `lib/generate.ts` — the 4-step generation pipeline (theme → copy → catalog → SEO pass).
- `lib/edits.ts` — plain-language edit engine (rules + Claude fallback).
- `lib/themes.ts` — curated presets, palette-to-theme builder, contrast math.
- `lib/mpesa.ts` — Daraja STK push with simulation mode.
- `lib/staticExport.ts` — the cPanel static-site renderer.
- `app/s/[slug]/**` — the multi-tenant storefront; `app/dashboard/**` — the owner studio.

## Going to production (scaling for many users)

1. **Database**: switch `prisma/schema.prisma` provider to `postgresql` (Supabase/Neon) and point `DATABASE_URL` at it — all JSON is stored as strings, so the schema ports as-is.
2. **Deploy Kuza to Vercel**, set `APP_URL`, `SESSION_SECRET`, `GOOGLE_CLIENT_ID/SECRET`.
3. **Set `ANTHROPIC_API_KEY`** to turn on Claude-written copy, image design analysis and open-ended plain-language edits.
4. **Set `MPESA_*` keys** (Daraja) to switch checkout from simulation to real STK push; the callback route `/api/mpesa/callback` is already wired.
5. **Custom domains**: point a wildcard domain at the app and map hostnames to site slugs in middleware (stores already resolve by slug).

All env vars are documented in [.env](.env).
