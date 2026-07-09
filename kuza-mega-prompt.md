# KUZA — AI Ecommerce Site Builder
## Mega-Prompt / Product & Technical Specification

Use this document as the master prompt when building this product with Claude Code or any AI coding agent. It defines the product, the user flows, the technical architecture, and the internal SOP the AI must follow when generating sites for users.

---

## 1. Product Vision

Kuza is a web application that lets a non-technical business owner in Kenya (or anywhere) go from "I have an idea" to a live, SEO-ready ecommerce website with zero code. The owner provides either:

- An image of a design they like (a screenshot, a competitor site, a Pinterest mockup, a hand-drawn concept), or
- A plain text description of their business ("I sell handmade scrubs in Nairobi")

Kuza's AI pipeline then reconstructs the frontend to match the reference pixel-for-pixel where an image was given, generates the backend (database schema, product catalog, cart, checkout, admin dashboard), bakes in SEO from the first line of code, and deploys the finished site to a live URL. The owner never opens a code editor.

The wedge is control. Ken Designers currently does this work manually for clients. Kuza turns that same workflow into a product the client can run themselves, or that Ken can white-label to run client work faster.

---

## 2. Core User Flow (non-technical owner)

1. **Sign in** with Google (no separate password, no signup form).
2. **Choose a starting point**: upload a design image, or type a description of the business.
3. **Answer a short structured interview** (5-8 questions max, plain language, no jargon): business name, what you sell, primary city/region, do you want M-Pesa payments, do you already have a domain.
4. **Preview generation**: Kuza shows a live preview of the homepage and one product page within minutes.
5. **Refine in plain language**: the owner types feedback ("make the buttons gold", "add a WhatsApp button") and the AI edits the live site, not code they have to touch.
6. **Connect payments**: M-Pesa Till/Paybill or Stripe, selected from a dropdown, credentials pasted in.
7. **Deploy**: one button. Kuza asks one question first — "Do you have hosting already (cPanel) or should we set up hosting for you?"
   - If cPanel: Kuza packages a static export and gives step-by-step upload instructions with screenshots, matched to the host's file manager.
   - If no hosting: Kuza creates a GitHub repo on the user's behalf (or its own managed repo), connects it to Vercel via the Vercel API, and deploys automatically. The user only sees a "Deploying..." progress bar and then a live URL.
8. **Share the URL.** Done.

The entire flow above must be achievable by someone who has never built a website, using only their phone.

---

## 3. Feature Breakdown

### 3.1 Image-to-Website (Design Vision Pipeline)

- User uploads a screenshot, photo, or mockup.
- Claude's vision capability analyzes: layout structure (header, hero, grid, footer), color palette (extract hex values), typography style (serif/sans, weight, size hierarchy), spacing rhythm, and component types (cards, carousels, buttons).
- Output is a structured design spec (JSON) before any code is written: sections, color tokens, font pairing, imagery style. This spec is shown to the user in plain language ("I see a dark navy background with gold accents and a bold serif headline font — is that right?") so they can correct it before code generation starts.
- Code generation then targets pixel parity against the source image, not a generic template. This is the single most important quality bar for the product: the output should look like the reference, not like "an AI made a website."

### 3.2 Text-to-Website

- If no image is given, the interview answers plus a short free-text description are used to select a design direction from a curated set of high-quality templates (not generic Bootstrap-style defaults), then customized with the business's actual colors, name, and content.

### 3.3 Backend Generation

- Every generated site includes: product catalog, categories, cart, checkout, order management, and a simple owner-facing admin dashboard (add/edit products, view orders, no code visible).
- Database: schema and migrations written automatically (see stack recommendation below). The user is never shown SQL.
- Payments: M-Pesa STK Push (Daraja API) as the primary rail for Kenyan sellers, Stripe/PayPal as secondary for cross-border sellers. eTIMS-compliant receipt fields should be part of the order schema from day one, since Kenyan sellers will need this for tax compliance.

### 3.4 SEO Built-In (non-negotiable)

Every generated site ships with, automatically, no owner input required beyond product names:
- Semantic HTML, correct heading hierarchy, descriptive alt text generated from product images.
- Auto-generated meta titles/descriptions per page, structured to rank (RankMath-equivalent quality, not an afterthought).
- Product structured data (schema.org Product, Offer, AggregateRating) so listings are eligible for Google Shopping/rich results.
- Auto-generated XML sitemap and robots.txt.
- Core Web Vitals by default: image optimization, lazy loading, no render-blocking scripts, fast hosting (Vercel edge network handles most of this for free).
- Local SEO fields (city/region, Google Business Profile link prompt) since most Kenyan sellers depend on local discovery.

### 3.5 Auth & Accounts

- Google OAuth only for v1. No email/password flow to maintain.
- Each account maps to one or more sites (agencies like Ken Designers may want to manage several client sites under one login — build this multi-site relationship in from the start).

### 3.6 Deployment Layer

- **Path A — Managed (default, easiest):** Kuza holds a GitHub App installation and a Vercel API token. On deploy, it programmatically creates a repo from the generated project, pushes the code, creates a Vercel project linked to that repo, sets environment variables (DB connection string, payment keys) via the Vercel API, and triggers a deployment. User sees a progress indicator and then a live `.vercel.app` URL, with an option to attach a custom domain later.
- **Path B — Self-hosted (cPanel):** Kuza exports a static build (or a simple PHP-compatible build if the stack requires it) as a zip, and generates a short numbered instruction sheet with screenshots specific to common Kenyan hosts (Truehost, Safaricom hosting, HostPinnacle) showing exactly where to upload via File Manager.
- Both paths must end at the same place: a working live URL the owner can share.

### 3.7 Iteration / Plain-Language Editing

- After launch, the owner can keep typing requests ("change the hero image", "add a size guide") and Kuza applies the change and redeploys automatically. This is what keeps them in the product instead of hiring someone once and leaving.

---

## 4. Recommended Technical Stack

- **Frontend generation target:** Next.js (App Router) + Tailwind CSS — matches modern deployment on Vercel with zero config, and it is the stack Ken already works in.
- **Database:** Postgres via Supabase (built-in auth option, storage for product images, generous free tier for early users) or Neon if a lighter serverless Postgres is preferred.
- **AI layer:** Claude API (vision for image analysis, text generation for code and copy). Use a multi-step pipeline rather than one giant prompt: (1) analyze image → design spec JSON, (2) design spec → component code, (3) business interview answers → content and copy, (4) SEO pass over generated pages, (5) QA pass that checks the build compiles before showing the preview.
- **Payments:** Daraja API (M-Pesa) for STK push; Stripe for card/international.
- **Deployment automation:** GitHub API (repo creation) + Vercel API (project creation, env vars, deploy triggers).
- **Hosting for Kuza itself:** Vercel, same as the sites it generates.

---

## 5. Internal AI SOP (the instructions the generation engine itself follows)

This is the standing operating procedure the AI must follow every time it generates a site, regardless of user input:

1. Never show code, SQL, or technical terminology to the end user. Translate every technical step into a plain-language equivalent.
2. If an image is provided, treat pixel-accuracy to that image as the top priority over "creativity." The user chose that design for a reason.
3. If no image is provided, never default to a generic templated look. Pull from a curated set of distinctive layouts and adapt real colors/fonts/content to the business, never leave placeholder Lorem Ipsum or stock phrasing in the final output.
4. SEO fields (meta title, meta description, alt text, structured data) are mandatory outputs of every page generation step, not an optional add-on.
5. Every generated ecommerce site must include M-Pesa as a configurable payment option by default for Kenyan sellers.
6. Before deployment, run an automated build check. Never hand a broken build to a non-technical user.
7. After every plain-language edit request, confirm back to the user in one sentence what changed, then show the updated preview. Do not ask the user to describe changes in technical terms.
8. Keep the owner's brand consistent across every page once established in step 1 of the interview (colors, name, tone) — no re-deriving brand identity mid-project.

---

## 6. What Makes This Different (positioning)

Most "AI website builders" produce a generic-looking site from a prompt. Kuza's differentiation is:
- Starting from an actual visual reference and matching it, not reinterpreting it.
- Backend and payments (specifically M-Pesa/eTIMS) included by default, not bolted on.
- SEO as a default output, not a paid add-on.
- A deployment path that works whether the user has existing hosting or none at all.
- Built by someone who has done this manually for dozens of Kenyan ecommerce clients and knows exactly where non-technical owners get stuck.

---

## 7. Suggested Build Order (for Claude Code implementation)

1. Auth (Google OAuth) + project/site data model.
2. Business interview flow (plain-language questions, stored as structured data).
3. Text-to-website generation path first (simpler, no vision step) to get an end-to-end flow working.
4. Image-to-website vision pipeline second, feeding into the same generation step 3 already built.
5. Admin dashboard for generated sites (products, orders).
6. M-Pesa Daraja integration.
7. SEO generation pass.
8. Deployment automation (GitHub + Vercel API).
9. cPanel export fallback path.
10. Plain-language iterative editing loop.
