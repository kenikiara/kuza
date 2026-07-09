import type { Theme, ThemeColors } from "./types";

// Curated design presets. Per the Kuza SOP: never default to a generic
// templated look — each preset is a distinctive, opinionated direction.
export const THEME_PRESETS: Record<string, Theme> = {
  "noir-gold": {
    preset: "noir-gold",
    colors: {
      bg: "#0d1321",
      surface: "#1a2238",
      text: "#f5f1e8",
      muted: "#9aa3b5",
      primary: "#d4af37",
      primaryText: "#141414",
      accent: "#d4af37",
      border: "#2a3450",
    },
    fonts: {
      heading: "Georgia, 'Times New Roman', serif",
      body: "'Segoe UI', system-ui, sans-serif",
    },
    radius: "0.25rem",
    heroStyle: "classic",
  },
  "terracotta-market": {
    preset: "terracotta-market",
    colors: {
      bg: "#fdf6ee",
      surface: "#ffffff",
      text: "#3a2a1e",
      muted: "#8c7361",
      primary: "#c1502e",
      primaryText: "#ffffff",
      accent: "#e0a458",
      border: "#ecdccb",
    },
    fonts: {
      heading: "Georgia, 'Times New Roman', serif",
      body: "'Segoe UI', system-ui, sans-serif",
    },
    radius: "1rem",
    heroStyle: "split",
  },
  "fresh-mint": {
    preset: "fresh-mint",
    colors: {
      bg: "#f4faf7",
      surface: "#ffffff",
      text: "#12312a",
      muted: "#5e7d74",
      primary: "#0e9f6e",
      primaryText: "#ffffff",
      accent: "#f4b400",
      border: "#d8ece4",
    },
    fonts: {
      heading: "'Segoe UI', system-ui, sans-serif",
      body: "'Segoe UI', system-ui, sans-serif",
    },
    radius: "0.75rem",
    heroStyle: "classic",
  },
  "bold-bazaar": {
    preset: "bold-bazaar",
    colors: {
      bg: "#fffbeb",
      surface: "#ffffff",
      text: "#1f1300",
      muted: "#7a6a4f",
      primary: "#111111",
      primaryText: "#ffd60a",
      accent: "#e63946",
      border: "#f0e2bf",
    },
    fonts: {
      heading: "'Arial Black', 'Segoe UI', sans-serif",
      body: "'Segoe UI', system-ui, sans-serif",
    },
    radius: "0rem",
    heroStyle: "minimal",
  },
  "soft-studio": {
    preset: "soft-studio",
    colors: {
      bg: "#faf7f2",
      surface: "#ffffff",
      text: "#2b2620",
      muted: "#87796a",
      primary: "#2b2620",
      primaryText: "#faf7f2",
      accent: "#b98a5e",
      border: "#eae3d7",
    },
    fonts: {
      heading: "Georgia, 'Times New Roman', serif",
      body: "'Segoe UI', system-ui, sans-serif",
    },
    radius: "0.5rem",
    heroStyle: "minimal",
  },
  electric: {
    preset: "electric",
    colors: {
      bg: "#0a0a0f",
      surface: "#15151f",
      text: "#f2f2f7",
      muted: "#8e8ea3",
      primary: "#7c5cff",
      primaryText: "#ffffff",
      accent: "#00e5a0",
      border: "#26263a",
    },
    fonts: {
      heading: "'Segoe UI', system-ui, sans-serif",
      body: "'Segoe UI', system-ui, sans-serif",
    },
    radius: "0.75rem",
    heroStyle: "split",
  },
};

// Which preset suits which kind of business (fallback design engine).
const CATEGORY_THEMES: Record<string, string> = {
  fashion: "noir-gold",
  beauty: "soft-studio",
  food: "terracotta-market",
  electronics: "electric",
  home: "soft-studio",
  crafts: "terracotta-market",
  agriculture: "fresh-mint",
  services: "fresh-mint",
  general: "bold-bazaar",
};

export function themeForCategory(category: string): Theme {
  const key = CATEGORY_THEMES[category] || "terracotta-market";
  return structuredClone(THEME_PRESETS[key]);
}

// --- color utilities -------------------------------------------------------

export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const v =
    h.length === 3
      ? h.split("").map((c) => c + c).join("")
      : h.padEnd(6, "0").slice(0, 6);
  return [
    parseInt(v.slice(0, 2), 16),
    parseInt(v.slice(2, 4), 16),
    parseInt(v.slice(4, 6), 16),
  ];
}

export function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

export function contrastText(bgHex: string): string {
  return luminance(bgHex) > 0.55 ? "#141414" : "#ffffff";
}

function mix(hex: string, withHex: string, amount: number): string {
  const a = hexToRgb(hex);
  const b = hexToRgb(withHex);
  const m = a.map((v, i) => Math.round(v + (b[i] - v) * amount));
  return `#${m.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

// Build a full theme from a palette extracted from an uploaded design image.
// Pixel-fidelity to the reference is the product's top quality bar, so the
// user's actual colors drive every token instead of a preset.
export function themeFromPalette(palette: string[], category: string): Theme {
  const base = themeForCategory(category);
  if (!palette || palette.length === 0) return base;

  const sorted = [...palette].sort((a, b) => luminance(a) - luminance(b));
  const darkest = sorted[0];
  const lightest = sorted[sorted.length - 1];
  const darkMode = luminance(darkest) < 0.25 && luminance(lightest) < 0.75;

  // The most saturated mid color becomes the primary action color.
  const saturation = (hex: string) => {
    const [r, g, b] = hexToRgb(hex);
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    return max === 0 ? 0 : (max - min) / max;
  };
  const vivid =
    [...palette].sort((a, b) => saturation(b) - saturation(a))[0] || lightest;

  const bg = darkMode ? darkest : lightest;
  const text = contrastText(bg);
  const colors: ThemeColors = {
    bg,
    surface: darkMode ? mix(bg, "#ffffff", 0.07) : "#ffffff",
    text,
    muted: mix(text, bg, 0.4),
    primary: vivid,
    primaryText: contrastText(vivid),
    accent: vivid,
    border: mix(bg, text, 0.15),
  };
  return { ...base, preset: "custom-from-image", colors };
}

// Plain-language color vocabulary for the edit engine.
export const COLOR_WORDS: Record<string, string> = {
  gold: "#d4af37",
  golden: "#d4af37",
  silver: "#c0c0c0",
  black: "#111111",
  white: "#ffffff",
  red: "#d32f2f",
  blue: "#1565c0",
  navy: "#0d1b3d",
  green: "#2e7d32",
  mint: "#0e9f6e",
  yellow: "#f4b400",
  orange: "#ef6c00",
  pink: "#d81b60",
  purple: "#6a1b9a",
  violet: "#7c5cff",
  teal: "#00796b",
  brown: "#5d4037",
  cream: "#faf3e0",
  beige: "#f5f0e6",
  maroon: "#7b1e2b",
  grey: "#757575",
  gray: "#757575",
};
