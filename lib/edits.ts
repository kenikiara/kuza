// Plain-language editing engine. The owner types things like "make the
// buttons gold" or "change the headline to Karibu" and Kuza applies the
// change — never showing code. With ANTHROPIC_API_KEY set, Claude interprets
// anything; the rule engine below covers the most common requests offline.

import { COLOR_WORDS, contrastText, THEME_PRESETS } from "./themes";
import { askClaude, extractJson, aiAvailable } from "./ai";
import type { Content, Theme } from "./types";

export type EditResult = {
  ok: boolean;
  summary: string;
  theme: Theme;
  content: Content;
};

function findColor(text: string): string | null {
  // hex code typed directly
  const hex = text.match(/#([0-9a-f]{3}|[0-9a-f]{6})\b/i);
  if (hex) return hex[0];
  for (const word of Object.keys(COLOR_WORDS)) {
    if (new RegExp(`\\b${word}\\b`, "i").test(text)) return COLOR_WORDS[word];
  }
  return null;
}

export async function applyEdit(
  request: string,
  theme: Theme,
  content: Content
): Promise<EditResult> {
  const t: Theme = structuredClone(theme);
  const c: Content = structuredClone(content);
  const req = request.trim();
  const lower = req.toLowerCase();
  const color = findColor(lower);

  // --- color changes -------------------------------------------------------
  if (color && /\b(button|buttons|cta)\b/.test(lower)) {
    t.colors.primary = color;
    t.colors.primaryText = contrastText(color);
    return { ok: true, summary: `Done — your buttons are now that color.`, theme: t, content: c };
  }
  if (color && /\bbackground\b/.test(lower)) {
    t.colors.bg = color;
    t.colors.text = contrastText(color);
    t.colors.muted = contrastText(color) === "#ffffff" ? "#c9c9d4" : "#6b6b76";
    t.colors.surface = contrastText(color) === "#ffffff" ? lighten(color, 0.08) : "#ffffff";
    t.colors.border = contrastText(color) === "#ffffff" ? lighten(color, 0.18) : darken(color, 0.08);
    return { ok: true, summary: `Done — the background color is updated (and I adjusted the text so it stays readable).`, theme: t, content: c };
  }
  if (color && /\b(accent|highlight)s?\b/.test(lower)) {
    t.colors.accent = color;
    return { ok: true, summary: `Done — accents now use that color.`, theme: t, content: c };
  }
  if (color) {
    // color mentioned with no clear target → treat as brand/primary color
    t.colors.primary = color;
    t.colors.primaryText = contrastText(color);
    t.colors.accent = color;
    return { ok: true, summary: `Done — I've made that your main brand color (buttons and highlights).`, theme: t, content: c };
  }

  // --- text changes --------------------------------------------------------
  const headlineMatch = req.match(/(?:headline|title|heading|hero text)\s*(?:to|:|say|says)\s*["“']?(.+?)["”']?$/i);
  if (headlineMatch) {
    c.hero.headline = headlineMatch[1];
    return { ok: true, summary: `Done — your homepage headline now says “${headlineMatch[1]}”.`, theme: t, content: c };
  }
  const subMatch = req.match(/(?:subtitle|subheading|tagline)\s*(?:to|:|say|says)\s*["“']?(.+?)["”']?$/i);
  if (subMatch) {
    c.hero.sub = subMatch[1];
    return { ok: true, summary: `Done — your subtitle is updated.`, theme: t, content: c };
  }
  const annMatch = req.match(/announcement\s*(?:bar)?\s*(?:to|:|say|says)\s*["“']?(.+?)["”']?$/i);
  if (annMatch) {
    c.announcement = annMatch[1];
    return { ok: true, summary: `Done — the announcement bar is updated.`, theme: t, content: c };
  }
  if (/\b(remove|hide|delete)\b.*announcement/i.test(lower)) {
    c.announcement = "";
    return { ok: true, summary: `Done — the announcement bar is gone.`, theme: t, content: c };
  }
  const ctaMatch = req.match(/(?:button text|cta)\s*(?:to|:|say|says)\s*["“']?(.+?)["”']?$/i);
  if (ctaMatch) {
    c.hero.cta = ctaMatch[1];
    return { ok: true, summary: `Done — the main button now says “${ctaMatch[1]}”.`, theme: t, content: c };
  }

  // --- style changes -------------------------------------------------------
  if (/\b(round|rounder|rounded|softer)\b/.test(lower)) {
    t.radius = "1.25rem";
    return { ok: true, summary: `Done — corners are now soft and rounded.`, theme: t, content: c };
  }
  if (/\b(square|sharp|straight)\b/.test(lower)) {
    t.radius = "0rem";
    return { ok: true, summary: `Done — corners are now sharp and square.`, theme: t, content: c };
  }
  if (/\bserif\b|\belegant\b|\bclassic\b/.test(lower)) {
    t.fonts.heading = "Georgia, 'Times New Roman', serif";
    return { ok: true, summary: `Done — headings now use an elegant serif font.`, theme: t, content: c };
  }
  if (/\bmodern\b|\bsans\b|\bclean\b/.test(lower)) {
    t.fonts.heading = "'Segoe UI', system-ui, sans-serif";
    return { ok: true, summary: `Done — headings now use a clean modern font.`, theme: t, content: c };
  }
  if (/\bdark mode\b|\bmake it dark\b|\bdark theme\b/.test(lower)) {
    const dark = THEME_PRESETS["noir-gold"].colors;
    t.colors = { ...dark, primary: t.colors.primary, primaryText: t.colors.primaryText };
    return { ok: true, summary: `Done — your site now has a dark look (keeping your brand color).`, theme: t, content: c };
  }
  if (/\blight mode\b|\bmake it light\b|\blight theme\b|\bbrighter\b/.test(lower)) {
    const light = THEME_PRESETS["soft-studio"].colors;
    t.colors = { ...light, primary: t.colors.primary, primaryText: t.colors.primaryText };
    return { ok: true, summary: `Done — your site now has a light, airy look.`, theme: t, content: c };
  }

  // switch to a named preset
  for (const key of Object.keys(THEME_PRESETS)) {
    if (lower.includes(key.replace("-", " ")) || lower.includes(key)) {
      const preset = structuredClone(THEME_PRESETS[key]);
      return { ok: true, summary: `Done — switched your design to the “${key.replace("-", " ")}” style.`, theme: preset, content: c };
    }
  }

  // --- fall back to Claude for anything else -------------------------------
  if (aiAvailable()) {
    const ai = extractJson<{ theme: Theme; content: Content; summary: string }>(
      await askClaude(
        "You edit a small ecommerce site's design tokens and content based on a plain-language request from a non-technical owner. Reply with JSON only: {theme, content, summary}. summary is one friendly sentence describing what changed. Keep every field present.",
        `Current theme: ${JSON.stringify(t)}\nCurrent content: ${JSON.stringify(c)}\nOwner request: ${req}`
      )
    );
    if (ai?.theme && ai?.content) {
      return { ok: true, summary: ai.summary || "Done — I've applied your change.", theme: ai.theme, content: ai.content };
    }
  }

  return {
    ok: false,
    summary:
      `I didn't quite catch that. Try things like: “make the buttons gold”, ` +
      `“change the headline to Karibu Nairobi”, “make it dark mode”, ` +
      `“rounder corners”, or “set the announcement to Free delivery this week”.`,
    theme: t,
    content: c,
  };
}

function lighten(hex: string, amt: number): string {
  return shade(hex, amt, 255);
}
function darken(hex: string, amt: number): string {
  return shade(hex, amt, 0);
}
function shade(hex: string, amt: number, target: number): string {
  const h = hex.replace("#", "");
  const v = h.length === 3 ? h.split("").map((x) => x + x).join("") : h;
  const parts = [0, 2, 4].map((i) => {
    const n = parseInt(v.slice(i, i + 2), 16);
    return Math.round(n + (target - n) * amt)
      .toString(16)
      .padStart(2, "0");
  });
  return `#${parts.join("")}`;
}
