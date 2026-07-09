export type ThemeColors = {
  bg: string;
  surface: string;
  text: string;
  muted: string;
  primary: string;
  primaryText: string;
  accent: string;
  border: string;
};

export type Theme = {
  preset: string;
  colors: ThemeColors;
  fonts: { heading: string; body: string };
  radius: string;
  heroStyle: "classic" | "split" | "minimal";
};

export type Content = {
  announcement: string;
  hero: { headline: string; sub: string; cta: string };
  about: { title: string; body: string };
  features: { title: string; body: string }[];
  testimonial: { quote: string; author: string } | null;
  footerTagline: string;
};

export type Seo = {
  title: string;
  description: string;
  keywords: string[];
};

export type Interview = {
  mode: "text" | "image";
  businessName: string;
  description: string;
  category: string;
  city: string;
  whatsapp: string;
  wantMpesa: boolean;
  hasDomain: boolean;
  palette?: string[]; // extracted from an uploaded design image
};

export type PaymentsConfig = {
  mpesa?: { type: "till" | "paybill"; shortcode: string; accountRef?: string };
  stripe?: { publishableKey: string };
  cod?: boolean;
};

export type CartItem = {
  productId: string;
  name: string;
  price: number;
  qty: number;
  imageUrl: string;
};

export function parseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}
