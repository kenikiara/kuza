// The Kuza generation pipeline. Multi-step, per the spec:
//   1. interview (+ optional image palette) -> design theme
//   2. interview -> content & copy
//   3. category -> starter product catalog
//   4. SEO pass over everything (mandatory, not optional)
// Claude enhances copy when a key is configured; the curated engine below
// guarantees a distinctive, non-generic result either way.

import { themeForCategory, themeFromPalette } from "./themes";
import { productImage } from "./productImage";
import { askClaude, extractJson, aiAvailable } from "./ai";
import type { Content, Interview, Seo, Theme } from "./types";
import { slugify } from "./format";

type StarterProduct = {
  name: string;
  description: string;
  price: number; // cents
  category: string;
};

const CATALOGS: Record<string, StarterProduct[]> = {
  fashion: [
    { name: "Ankara Maxi Dress", description: "Flowing floor-length dress cut from bold Ankara print cotton. Fully lined, with side pockets.", price: 350000, category: "Dresses" },
    { name: "Classic Denim Jacket", description: "Structured denim jacket with brass buttons. Layers over anything, all year round.", price: 280000, category: "Jackets" },
    { name: "Leather Sandals", description: "Hand-stitched leather sandals made to last. Cushioned sole for all-day wear.", price: 180000, category: "Footwear" },
    { name: "Silk Head Wrap", description: "Soft silk-blend head wrap in rich, saturated tones. Generous length for versatile styling.", price: 95000, category: "Accessories" },
    { name: "Tailored Kitenge Shirt", description: "Slim-fit shirt in premium kitenge fabric. Sharp enough for the office, easy enough for the weekend.", price: 220000, category: "Shirts" },
    { name: "Beaded Statement Necklace", description: "Hand-beaded necklace by local artisans. Each piece is one of a kind.", price: 120000, category: "Accessories" },
  ],
  beauty: [
    { name: "Shea Butter Body Scrub", description: "Whipped shea and raw sugar scrub that buffs away dry skin and locks in moisture.", price: 85000, category: "Body Care" },
    { name: "Vitamin C Glow Serum", description: "Brightening serum with stabilized vitamin C. Fades dark spots and evens tone in 4 weeks.", price: 150000, category: "Skincare" },
    { name: "Coconut Hair Oil", description: "Cold-pressed coconut oil infused with rosemary. Strengthens edges and seals in moisture.", price: 65000, category: "Hair Care" },
    { name: "Charcoal Detox Soap", description: "Activated charcoal bar that deep-cleans without stripping. Great for oily skin.", price: 45000, category: "Body Care" },
    { name: "Rose Water Toner", description: "Pure steam-distilled rose water. Tightens pores and calms irritated skin.", price: 70000, category: "Skincare" },
    { name: "Lip Butter Trio", description: "Three richly tinted lip butters in warm everyday shades.", price: 90000, category: "Makeup" },
  ],
  food: [
    { name: "Kenyan AA Coffee Beans (500g)", description: "Single-origin AA beans from the slopes of Mt. Kenya. Bright, fruity, freshly roasted weekly.", price: 120000, category: "Coffee" },
    { name: "Raw Forest Honey (1L)", description: "Unprocessed honey harvested from acacia forests. Thick, golden and never heated.", price: 150000, category: "Pantry" },
    { name: "Spiced Chai Masala Blend", description: "Our signature blend of cardamom, ginger, cinnamon and clove for perfect chai.", price: 55000, category: "Tea & Spices" },
    { name: "Macadamia Nuts (250g)", description: "Buttery roasted macadamias grown in Embu. Lightly salted.", price: 80000, category: "Snacks" },
    { name: "Dried Mango Strips", description: "Sun-dried Kilifi mango with nothing added. Chewy, sweet, addictive.", price: 45000, category: "Snacks" },
    { name: "Chili Oil (Extra Hot)", description: "Small-batch chili oil with garlic and peppercorns. A little goes a long way.", price: 60000, category: "Pantry" },
  ],
  electronics: [
    { name: "Wireless Earbuds Pro", description: "Bluetooth 5.3 earbuds with noise isolation and 30-hour battery via the charging case.", price: 450000, category: "Audio" },
    { name: "20,000mAh Power Bank", description: "Fast-charge power bank with dual USB-C. Charges a phone four times over.", price: 320000, category: "Power" },
    { name: "Smart Fitness Band", description: "Tracks steps, heart rate and sleep. Two-week battery, water resistant.", price: 280000, category: "Wearables" },
    { name: "Portable Bluetooth Speaker", description: "Rich 360° sound in a rugged, splash-proof body. 12-hour playtime.", price: 380000, category: "Audio" },
    { name: "Phone Tripod & Ring Light", description: "Adjustable tripod with dimmable ring light — everything you need to start creating.", price: 195000, category: "Accessories" },
    { name: "65W GaN Fast Charger", description: "Pocket-size charger that powers a laptop, tablet and phone at once.", price: 240000, category: "Power" },
  ],
  home: [
    { name: "Handwoven Sisal Basket", description: "Traditional kiondo basket handwoven from natural sisal with leather handles.", price: 180000, category: "Storage" },
    { name: "Soy Wax Candle — Amber & Oud", description: "Hand-poured soy candle with 45 hours of burn time. Warm, layered scent.", price: 95000, category: "Fragrance" },
    { name: "Linen Throw Pillow Set", description: "Two stonewashed linen pillow covers in earthy tones. Hidden zippers, 45×45cm.", price: 160000, category: "Textiles" },
    { name: "Acacia Wood Serving Board", description: "Solid acacia board for serving or styling. Each grain pattern is unique.", price: 140000, category: "Kitchen" },
    { name: "Ceramic Table Vase", description: "Matte ceramic vase thrown by hand. Holds its own with or without flowers.", price: 130000, category: "Decor" },
    { name: "Woven Wall Hanging", description: "Statement fiber art woven from cotton and wool on a driftwood rod.", price: 220000, category: "Decor" },
  ],
  crafts: [
    { name: "Maasai Beaded Bracelet Set", description: "Set of three hand-beaded bracelets in traditional Maasai colorwork.", price: 75000, category: "Jewelry" },
    { name: "Soapstone Sculpture", description: "Hand-carved Kisii soapstone sculpture, polished to a soft sheen.", price: 165000, category: "Sculpture" },
    { name: "Leather Journal", description: "Full-grain leather journal with 200 pages of recycled cotton paper.", price: 135000, category: "Stationery" },
    { name: "Batik Wall Art", description: "Original batik on cotton, hand-dyed in layered indigo and ochre.", price: 250000, category: "Art" },
    { name: "Recycled Brass Earrings", description: "Geometric earrings cast from recycled brass by Nairobi artisans.", price: 85000, category: "Jewelry" },
    { name: "Woven Table Runner", description: "Handloomed cotton runner in bold geometric patterns.", price: 110000, category: "Textiles" },
  ],
  agriculture: [
    { name: "Certified Maize Seed (2kg)", description: "High-yield drought-tolerant hybrid maize seed, KEPHIS certified.", price: 78000, category: "Seeds" },
    { name: "Organic Fertilizer (25kg)", description: "Composted organic fertilizer that rebuilds soil structure season after season.", price: 185000, category: "Inputs" },
    { name: "Drip Irrigation Kit (1/8 acre)", description: "Complete drip kit with tank connector — cuts water use by 60%.", price: 950000, category: "Equipment" },
    { name: "Day-Old Improved Kienyeji Chicks (10)", description: "Vaccinated improved kienyeji chicks from a licensed hatchery.", price: 120000, category: "Livestock" },
    { name: "Knapsack Sprayer (16L)", description: "Durable 16-litre sprayer with brass nozzle and padded straps.", price: 260000, category: "Equipment" },
    { name: "Avocado Seedlings — Hass (5)", description: "Grafted Hass avocado seedlings ready for transplanting.", price: 100000, category: "Seedlings" },
  ],
  services: [
    { name: "Standard Package", description: "Our most popular option — everything most clients need to get started.", price: 500000, category: "Packages" },
    { name: "Premium Package", description: "The full experience with priority scheduling and extended support.", price: 1200000, category: "Packages" },
    { name: "Consultation Session", description: "A focused one-hour session to assess your needs and map next steps.", price: 150000, category: "Sessions" },
    { name: "Starter Package", description: "A lean entry point if you want to try us out before committing.", price: 250000, category: "Packages" },
  ],
  general: [
    { name: "Bestseller Bundle", description: "Our three most-loved products together at a friendly price.", price: 250000, category: "Bundles" },
    { name: "Signature Item", description: "The product that started it all — and still our #1 seller.", price: 150000, category: "Featured" },
    { name: "Gift Set", description: "Ready-to-gift set, beautifully packed with a handwritten card option.", price: 200000, category: "Gifts" },
    { name: "New Arrival", description: "Fresh off the shelf — be the first to try it.", price: 180000, category: "New" },
    { name: "Everyday Essential", description: "The reliable staple our customers reorder month after month.", price: 90000, category: "Featured" },
    { name: "Limited Edition", description: "A small-batch release. When it's gone, it's gone.", price: 300000, category: "Featured" },
  ],
};

export const CATEGORY_LABELS: Record<string, string> = {
  fashion: "Fashion & Clothing",
  beauty: "Beauty & Cosmetics",
  food: "Food & Beverages",
  electronics: "Electronics & Gadgets",
  home: "Home & Decor",
  crafts: "Arts & Crafts",
  agriculture: "Agriculture & Farm",
  services: "Services",
  general: "General Store",
};

function fallbackContent(iv: Interview): Content {
  const name = iv.businessName;
  const city = iv.city || "Kenya";
  const desc = iv.description.trim();
  const what =
    desc.length > 3
      ? desc.replace(/^(i|we)\s+(sell|make|offer|do|provide)\s+/i, "")
      : "quality products";

  const heroByCategory: Record<string, { headline: string; sub: string }> = {
    fashion: {
      headline: `Wear what you mean.`,
      sub: `${name} brings you ${what} — made with care, delivered across ${city} and beyond.`,
    },
    beauty: {
      headline: `Your skin already knows.`,
      sub: `${name} makes ${what} with honest ingredients. Loved in ${city}, shipped countrywide.`,
    },
    food: {
      headline: `Taste the difference care makes.`,
      sub: `${name} brings ${what} straight to your door, fresh from ${city}.`,
    },
    electronics: {
      headline: `Tech that keeps up with you.`,
      sub: `${name} stocks genuine ${what} with warranty and same-day delivery in ${city}.`,
    },
    home: {
      headline: `Make it feel like home.`,
      sub: `${name} curates ${what} that turn a house into your favourite place.`,
    },
    crafts: {
      headline: `Made by hand. Made to matter.`,
      sub: `${name} crafts ${what} — every piece with its own story, from ${city} to your home.`,
    },
    agriculture: {
      headline: `Grow more with every season.`,
      sub: `${name} supplies trusted ${what} to farmers in ${city} and across Kenya.`,
    },
    services: {
      headline: `Done right. On time.`,
      sub: `${name} delivers ${what} you can rely on, right here in ${city}.`,
    },
    general: {
      headline: `Everything you came for.`,
      sub: `${name} — ${what}, fair prices, fast delivery in ${city}.`,
    },
  };

  const hero = heroByCategory[iv.category] || heroByCategory.general;

  return {
    announcement: `Free delivery in ${city} on orders this week 🎉`,
    hero: { ...hero, cta: "Shop now" },
    about: {
      title: `About ${name}`,
      body: `${name} started with a simple idea: ${
        desc || "bring quality products to our community"
      }. We're based in ${city} and we treat every order like it's for a neighbour — because it usually is. Order online, pay with M-Pesa, and we'll handle the rest.`,
    },
    features: [
      {
        title: "Pay with M-Pesa",
        body: "Check out in seconds with an STK push straight to your phone. No cards needed.",
      },
      {
        title: `Fast delivery in ${city}`,
        body: "Same-day dispatch on orders placed before 3pm, countrywide shipping available.",
      },
      {
        title: "Real people, real support",
        body: "Questions? Reach us on WhatsApp any time — we reply fast.",
      },
    ],
    testimonial: {
      quote: `Ordered in the morning, delivered by evening. The quality is even better than the photos. ${name} has a customer for life.`,
      author: `A happy customer in ${city}`,
    },
    footerTagline: `${name} — proudly serving ${city}.`,
  };
}

function seoPass(iv: Interview, content: Content): Seo {
  const city = iv.city || "Kenya";
  const catLabel = CATEGORY_LABELS[iv.category] || "Online Store";
  return {
    title: `${iv.businessName} — ${catLabel} in ${city} | Shop Online`,
    description: `${content.hero.sub} Order online with M-Pesa. ${catLabel} in ${city}, Kenya.`.slice(0, 158),
    keywords: [
      iv.businessName.toLowerCase(),
      `${catLabel.toLowerCase()} ${city.toLowerCase()}`,
      `buy ${catLabel.toLowerCase()} online kenya`,
      "m-pesa checkout",
    ],
  };
}

export type GenerationResult = {
  theme: Theme;
  content: Content;
  seo: Seo;
  products: {
    name: string;
    slug: string;
    description: string;
    price: number;
    imageUrl: string;
    category: string;
    metaTitle: string;
    metaDesc: string;
    altText: string;
  }[];
};

export async function generateSite(iv: Interview): Promise<GenerationResult> {
  // Step 1 — design theme (image palette wins over category preset)
  const theme =
    iv.mode === "image" && iv.palette?.length
      ? themeFromPalette(iv.palette, iv.category)
      : themeForCategory(iv.category);

  // Step 2 — content & copy
  let content = fallbackContent(iv);
  if (aiAvailable()) {
    const ai = extractJson<Content>(
      await askClaude(
        "You write concise, warm, specific ecommerce copy for small Kenyan businesses. Never use placeholder or generic phrasing. Reply with JSON only.",
        `Business: ${iv.businessName}. Sells: ${iv.description}. Category: ${iv.category}. City: ${iv.city}. Produce JSON matching exactly this shape: ${JSON.stringify(
          content
        )}`
      )
    );
    if (ai?.hero?.headline) content = { ...content, ...ai };
  }

  // Step 3 — starter catalog with branded imagery
  const catalog = CATALOGS[iv.category] || CATALOGS.general;
  const products = catalog.map((p) => ({
    name: p.name,
    slug: slugify(p.name),
    description: p.description,
    price: p.price,
    category: p.category,
    imageUrl: productImage(
      p.name,
      theme.colors.primary,
      theme.colors.bg,
      theme.colors.accent
    ),
    // Step 4 — SEO pass: every page ships with meta + alt text, mandatory
    metaTitle: `${p.name} | ${iv.businessName}`,
    metaDesc: `${p.description} Order online from ${iv.businessName}${
      iv.city ? ` in ${iv.city}` : ""
    } — pay with M-Pesa.`.slice(0, 158),
    altText: `${p.name} from ${iv.businessName}`,
  }));

  const seo = seoPass(iv, content);

  return { theme, content, seo, products };
}
