"use client";

// The store creation wizard: plain-language interview, optional design-image
// upload (palette is extracted client-side and confirmed with the user before
// generation — per the Kuza SOP), then live generation progress.

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

const CATEGORIES = [
  { key: "fashion", label: "Fashion & Clothing", emoji: "👗" },
  { key: "beauty", label: "Beauty & Cosmetics", emoji: "🧴" },
  { key: "food", label: "Food & Beverages", emoji: "🍯" },
  { key: "electronics", label: "Electronics & Gadgets", emoji: "🎧" },
  { key: "home", label: "Home & Decor", emoji: "🏺" },
  { key: "crafts", label: "Arts & Crafts", emoji: "🎨" },
  { key: "agriculture", label: "Agriculture & Farm", emoji: "🌱" },
  { key: "services", label: "Services", emoji: "🛠️" },
  { key: "general", label: "Something else", emoji: "🛍️" },
];

const GEN_STEPS = [
  "Reading your answers…",
  "Choosing your design direction…",
  "Writing your homepage…",
  "Stocking your starter catalog…",
  "Optimizing for Google (SEO)…",
  "Final quality check…",
];

function extractPalette(img: HTMLImageElement): string[] {
  const canvas = document.createElement("canvas");
  const size = 64;
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return [];
  ctx.drawImage(img, 0, 0, size, size);
  const { data } = ctx.getImageData(0, 0, size, size);
  const buckets = new Map<string, { r: number; g: number; b: number; n: number }>();
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue;
    const r = data[i], g = data[i + 1], b = data[i + 2];
    // quantize to 32-step buckets
    const key = `${r >> 5}-${g >> 5}-${b >> 5}`;
    const bucket = buckets.get(key) || { r: 0, g: 0, b: 0, n: 0 };
    bucket.r += r; bucket.g += g; bucket.b += b; bucket.n += 1;
    buckets.set(key, bucket);
  }
  const sorted = [...buckets.values()].sort((a, b) => b.n - a.n).slice(0, 6);
  return sorted.map((b) => {
    const hex = (v: number) =>
      Math.round(v / b.n).toString(16).padStart(2, "0");
    return `#${hex(b.r)}${hex(b.g)}${hex(b.b)}`;
  });
}

export default function NewStoreWizard() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<"start" | "interview" | "generating">("start");
  const [mode, setMode] = useState<"text" | "image">("text");
  const [palette, setPalette] = useState<string[]>([]);
  const [imageName, setImageName] = useState("");

  const [businessName, setBusinessName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [city, setCity] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [wantMpesa, setWantMpesa] = useState(true);
  const [hasDomain, setHasDomain] = useState(false);

  const [genStep, setGenStep] = useState(0);
  const [error, setError] = useState("");

  function onImage(file: File) {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setPalette(extractPalette(img));
      setImageName(file.name);
      setMode("image");
      URL.revokeObjectURL(url);
    };
    img.src = url;
  }

  async function generate() {
    setStep("generating");
    setError("");
    // animate through the pipeline steps while the server works
    let i = 0;
    const timer = setInterval(() => {
      i = Math.min(i + 1, GEN_STEPS.length - 1);
      setGenStep(i);
    }, 900);

    const res = await fetch("/api/sites", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        mode,
        businessName,
        description,
        category: category || "general",
        city,
        whatsapp,
        wantMpesa,
        hasDomain,
        palette: mode === "image" ? palette : undefined,
      }),
    });
    clearInterval(timer);
    if (res.ok) {
      const { id } = await res.json();
      setGenStep(GEN_STEPS.length - 1);
      router.push(`/dashboard/sites/${id}?created=1`);
    } else {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Something went wrong — please try again.");
      setStep("interview");
    }
  }

  const canSubmit = businessName.trim().length > 1 && description.trim().length > 2;

  if (step === "generating") {
    return (
      <div className="mx-auto max-w-md py-20 text-center">
        <div className="mx-auto mb-8 flex h-16 w-16 animate-pulse-soft items-center justify-center rounded-2xl bg-[#0b3d2e] text-2xl font-black text-[#e8b64c]">
          K
        </div>
        <h1 className="text-xl font-bold text-gray-900">
          Building {businessName}…
        </h1>
        <div className="mt-8 space-y-3 text-left">
          {GEN_STEPS.map((s, i) => (
            <div
              key={s}
              className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm transition ${
                i < genStep
                  ? "bg-green-50 text-green-700"
                  : i === genStep
                    ? "bg-white font-semibold text-gray-900 shadow-sm ring-1 ring-black/5"
                    : "text-gray-400"
              }`}
            >
              <span>{i < genStep ? "✓" : i === genStep ? "●" : "○"}</span>
              {s}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (step === "start") {
    return (
      <div className="mx-auto max-w-2xl py-10">
        <h1 className="text-2xl font-black tracking-tight text-gray-900">
          How do you want to start?
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Either way, Kuza builds the whole store — design, products, checkout
          and SEO.
        </p>
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          <button
            onClick={() => {
              setMode("text");
              setStep("interview");
            }}
            className="rounded-2xl border-2 border-transparent bg-white p-8 text-left shadow-sm ring-1 ring-black/5 transition hover:border-[#0b3d2e]"
          >
            <div className="text-3xl">💬</div>
            <h2 className="mt-3 font-bold text-gray-900">
              Describe my business
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              “I sell handmade scrubs in Nairobi.” That's enough — we'll take
              it from there.
            </p>
          </button>
          <button
            onClick={() => fileRef.current?.click()}
            className="rounded-2xl border-2 border-transparent bg-white p-8 text-left shadow-sm ring-1 ring-black/5 transition hover:border-[#0b3d2e]"
          >
            <div className="text-3xl">🖼️</div>
            <h2 className="mt-3 font-bold text-gray-900">
              Upload a design I love
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              A screenshot, a Pinterest mockup, a competitor's site — Kuza
              matches its look.
            </p>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onImage(f);
            }}
          />
        </div>

        {mode === "image" && palette.length > 0 && (
          <div className="animate-fade-up mt-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5">
            <p className="text-sm font-semibold text-gray-900">
              Here's what I see in “{imageName}” — does this look right?
            </p>
            <div className="mt-3 flex gap-2">
              {palette.map((c) => (
                <span
                  key={c}
                  className="h-10 w-10 rounded-lg ring-1 ring-black/10"
                  style={{ background: c }}
                  title={c}
                />
              ))}
            </div>
            <p className="mt-2 text-xs text-gray-500">
              I'll build your store around these colors. You can change
              anything later just by typing.
            </p>
            <div className="mt-4 flex gap-3">
              <button
                onClick={() => setStep("interview")}
                className="rounded-full bg-[#0b3d2e] px-5 py-2.5 text-sm font-semibold text-white hover:brightness-125"
              >
                Yes, looks right →
              </button>
              <button
                onClick={() => fileRef.current?.click()}
                className="rounded-full border border-gray-300 px-5 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50"
              >
                Try another image
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // interview
  return (
    <div className="mx-auto max-w-xl py-8">
      <button
        onClick={() => setStep("start")}
        className="mb-4 text-sm text-gray-400 hover:text-gray-600"
      >
        ← Back
      </button>
      <h1 className="text-2xl font-black tracking-tight text-gray-900">
        A few quick questions
      </h1>
      <p className="mt-1 text-sm text-gray-500">
        Plain language only — no tech knowledge needed.
      </p>

      <div className="mt-7 space-y-6">
        <div>
          <label className="mb-1.5 block text-sm font-semibold text-gray-800">
            What's your business called?
          </label>
          <input
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
            placeholder="e.g. Zawadi Naturals"
            className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-gray-900 outline-none focus:border-[#0b3d2e]"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-semibold text-gray-800">
            What do you sell?
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. handmade body scrubs and natural skincare"
            rows={2}
            className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-gray-900 outline-none focus:border-[#0b3d2e]"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-semibold text-gray-800">
            Which fits best?
          </label>
          <div className="grid grid-cols-3 gap-2">
            {CATEGORIES.map((c) => (
              <button
                key={c.key}
                onClick={() => setCategory(c.key)}
                className={`rounded-xl border px-2 py-2.5 text-xs font-medium transition ${
                  category === c.key
                    ? "border-[#0b3d2e] bg-[#0b3d2e] text-white"
                    : "border-gray-300 bg-white text-gray-600 hover:border-gray-400"
                }`}
              >
                <span className="mr-1">{c.emoji}</span>
                {c.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-gray-800">
              Your main city or town
            </label>
            <input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="e.g. Nairobi"
              className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-gray-900 outline-none focus:border-[#0b3d2e]"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-gray-800">
              WhatsApp number{" "}
              <span className="font-normal text-gray-400">(optional)</span>
            </label>
            <input
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder="e.g. 0712 345 678"
              className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-gray-900 outline-none focus:border-[#0b3d2e]"
            />
          </div>
        </div>

        <label className="flex cursor-pointer items-center justify-between rounded-xl bg-white p-4 ring-1 ring-black/5">
          <div>
            <span className="text-sm font-semibold text-gray-800">
              Accept M-Pesa payments?
            </span>
            <p className="text-xs text-gray-500">
              Customers pay by STK push. You can add your Till/Paybill later.
            </p>
          </div>
          <input
            type="checkbox"
            checked={wantMpesa}
            onChange={(e) => setWantMpesa(e.target.checked)}
            className="h-5 w-5 accent-[#0b3d2e]"
          />
        </label>

        <label className="flex cursor-pointer items-center justify-between rounded-xl bg-white p-4 ring-1 ring-black/5">
          <div>
            <span className="text-sm font-semibold text-gray-800">
              Do you already own a domain name?
            </span>
            <p className="text-xs text-gray-500">
              Like mybusiness.co.ke — if not, don't worry, we'll give you a
              free web address.
            </p>
          </div>
          <input
            type="checkbox"
            checked={hasDomain}
            onChange={(e) => setHasDomain(e.target.checked)}
            className="h-5 w-5 accent-[#0b3d2e]"
          />
        </label>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          disabled={!canSubmit}
          onClick={generate}
          className="w-full rounded-full bg-[#0b3d2e] py-3.5 font-bold text-white transition hover:brightness-125 disabled:opacity-40"
        >
          Build my store ✨
        </button>
      </div>
    </div>
  );
}
