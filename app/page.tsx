import Link from "next/link";
import { getCurrentUser } from "@/lib/session";

const steps = [
  {
    n: "01",
    title: "Tell us about your business",
    body: "Answer a few plain-language questions — or just upload a picture of a design you love.",
  },
  {
    n: "02",
    title: "Watch your store appear",
    body: "Kuza designs your site, writes your copy, stocks a starter catalog and bakes in SEO. In minutes, not weeks.",
  },
  {
    n: "03",
    title: "Sell with M-Pesa, today",
    body: "One button to go live. Customers pay by STK push straight to your till. You just share the link.",
  },
];

const features = [
  {
    title: "Start from any design image",
    body: "Screenshot a site you love, snap a Pinterest mockup — Kuza reads the colors and layout and matches it, pixel for pixel. Not a reinterpretation.",
  },
  {
    title: "M-Pesa built in, not bolted on",
    body: "STK push checkout with your Till or Paybill, plus eTIMS-ready receipts for KRA compliance. Card payments too, when you go cross-border.",
  },
  {
    title: "SEO from the first line of code",
    body: "Meta titles, structured data, sitemaps, alt text, Core Web Vitals — every store ships ready to rank on Google, automatically.",
  },
  {
    title: "Edit by typing, not coding",
    body: "“Make the buttons gold.” “Add a WhatsApp button.” Type it, see it change. You never touch code — there is no code to touch.",
  },
  {
    title: "A real backend, day one",
    body: "Products, categories, cart, orders and a simple dashboard to run it all — from your phone.",
  },
  {
    title: "Live wherever you want",
    body: "Instant hosting on Kuza, one-click deploys, or export a package for your own cPanel host. Every path ends at a live URL.",
  },
];

export default async function Landing() {
  const user = await getCurrentUser();
  return (
    <main className="min-h-screen bg-white text-[#030303]">
      {/* Nav */}
      <nav className="sticky top-0 z-50 border-b border-black/5 bg-white/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2 text-xl font-extrabold tracking-tight">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#006fff] font-black text-white">
              K
            </span>
            Kuza
          </div>
          <div className="flex items-center gap-4 text-sm">
            {user ? (
              <Link
                href="/dashboard"
                className="rounded-full bg-[#006fff] px-5 py-2 font-semibold text-white shadow-[0_8px_24px_var(--kd-glow)] transition hover:brightness-110"
              >
                Open dashboard
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="font-medium text-black/60 hover:text-black"
                >
                  Sign in
                </Link>
                <Link
                  href="/login"
                  className="rounded-full bg-[#006fff] px-5 py-2 font-semibold text-white shadow-[0_8px_24px_var(--kd-glow)] transition hover:brightness-110"
                >
                  Start free
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-6 pb-20 pt-20 text-center">
        <p className="animate-fade-up mb-6 inline-block rounded-full border border-[#006fff]/25 bg-[#006fff]/5 px-4 py-1.5 text-xs font-semibold tracking-wide text-[#006fff]">
          KUZA — SWAHILI FOR “GROW”
        </p>
        <h1
          className="animate-fade-up mx-auto max-w-3xl text-5xl font-black leading-[1.05] tracking-tight md:text-6xl"
          style={{ animationDelay: "0.05s" }}
        >
          From <span className="text-[#006fff]">“I have an idea”</span> to a
          live online store. In minutes.
        </h1>
        <p
          className="animate-fade-up mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-black/60"
          style={{ animationDelay: "0.1s" }}
        >
          Describe your business — or upload a design you love — and Kuza
          builds the whole thing: design, products, cart, M-Pesa checkout and
          Google-ready SEO. No code. No jargon. Works from your phone.
        </p>
        <div
          className="animate-fade-up mt-9 flex items-center justify-center gap-4"
          style={{ animationDelay: "0.15s" }}
        >
          <Link
            href={user ? "/dashboard/new" : "/login"}
            className="rounded-full bg-[#006fff] px-8 py-3.5 text-base font-bold text-white shadow-[0_12px_32px_var(--kd-glow)] transition hover:-translate-y-0.5 hover:brightness-110"
          >
            Build my store →
          </Link>
          <a
            href="#how"
            className="rounded-full border border-black/15 px-8 py-3.5 text-base font-semibold text-[#030303] transition hover:border-black/40"
          >
            How it works
          </a>
        </div>

        {/* mock preview strip */}
        <div
          className="animate-fade-up mx-auto mt-16 grid max-w-4xl grid-cols-3 gap-4"
          style={{ animationDelay: "0.2s" }}
        >
          {[
            { bg: "#0d1321", fg: "#d4af37", label: "Noir Gold" },
            { bg: "#fdf6ee", fg: "#c1502e", label: "Terracotta" },
            { bg: "#0a0a0f", fg: "#7c5cff", label: "Electric" },
          ].map((t) => (
            <div
              key={t.label}
              className="overflow-hidden rounded-xl border border-black/10 shadow-xl"
              style={{ background: t.bg }}
            >
              <div className="flex items-center gap-1.5 border-b border-white/10 px-3 py-2">
                <span className="h-2 w-2 rounded-full bg-white/20" />
                <span className="h-2 w-2 rounded-full bg-white/20" />
                <span className="h-2 w-2 rounded-full bg-white/20" />
              </div>
              <div className="p-4 text-left">
                <div
                  className="mb-2 h-2.5 w-3/4 rounded"
                  style={{ background: t.fg }}
                />
                <div className="mb-3 h-1.5 w-1/2 rounded bg-white/20" />
                <div className="grid grid-cols-2 gap-2">
                  <div className="h-10 rounded bg-white/10" />
                  <div className="h-10 rounded bg-white/10" />
                </div>
                <div
                  className="mt-3 h-5 w-20 rounded-full"
                  style={{ background: t.fg }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="bg-[#f5f5f5] px-6 py-20">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-center text-3xl font-black tracking-tight md:text-4xl">
            Three steps. <span className="text-[#006fff]">Zero code.</span>
          </h2>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {steps.map((s) => (
              <div
                key={s.n}
                className="rounded-2xl border border-black/5 bg-white p-8 transition hover:-translate-y-1 hover:shadow-[0_20px_50px_rgba(3,3,3,0.08)]"
              >
                <div className="text-4xl font-black tracking-tight text-[#006fff]">
                  {s.n}
                </div>
                <h3 className="mt-4 text-lg font-bold">{s.title}</h3>
                <p className="mt-2 leading-relaxed text-black/55">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="px-6 py-20">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-center text-3xl font-black tracking-tight md:text-4xl">
            Everything a real store needs.{" "}
            <span className="text-[#006fff]">Nothing you have to build.</span>
          </h2>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {features.map((f) => (
              <div
                key={f.title}
                className="rounded-2xl border border-black/8 bg-white p-7 transition hover:-translate-y-1 hover:border-[#006fff]/40 hover:shadow-[0_20px_50px_rgba(0,111,255,0.10)]"
              >
                <h3 className="font-bold text-[#006fff]">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-black/55">
                  {f.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-6 pb-24">
        <div className="mx-auto max-w-3xl rounded-3xl bg-[#006fff] p-12 text-center text-white shadow-[0_30px_80px_var(--kd-glow)]">
          <h2 className="text-3xl font-black tracking-tight">
            Your store could be live before lunch.
          </h2>
          <p className="mt-3 font-medium opacity-85">
            Free to build. Pay only when you're ready to grow.
          </p>
          <Link
            href={user ? "/dashboard/new" : "/login"}
            className="mt-7 inline-block rounded-full bg-white px-9 py-3.5 font-bold text-[#006fff] transition hover:-translate-y-0.5"
          >
            Start building free →
          </Link>
        </div>
      </section>

      <footer className="bg-[#030303] px-6 py-10 text-sm text-white/60">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-3 text-center">
          <div className="flex items-center gap-2 font-extrabold text-white">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#006fff] text-sm font-black text-white">
              K
            </span>
            Kuza
          </div>
          <p>Built for African entrepreneurs · M-Pesa ready · SEO first</p>
          <p>
            Made by{" "}
            <a
              href="https://kendesigners.com"
              target="_blank"
              className="font-semibold text-[#006fff] hover:underline"
            >
              kendesigners.com
            </a>
          </p>
        </div>
      </footer>
    </main>
  );
}
