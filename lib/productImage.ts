// Self-contained product imagery: an SVG rendered as a data URI using the
// store's own design tokens, so every catalog looks branded from minute one
// (owners replace these with real photos from the dashboard).

export function productImage(
  name: string,
  primary: string,
  bg: string,
  accent: string
): string {
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || "")
    .join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${bg}"/>
      <stop offset="1" stop-color="${primary}" stop-opacity="0.35"/>
    </linearGradient>
  </defs>
  <rect width="600" height="600" fill="url(#g)"/>
  <circle cx="470" cy="120" r="160" fill="${accent}" opacity="0.18"/>
  <circle cx="110" cy="500" r="130" fill="${primary}" opacity="0.14"/>
  <rect x="150" y="150" width="300" height="300" rx="24" fill="${primary}" opacity="0.9"/>
  <text x="300" y="330" font-family="Georgia, serif" font-size="120" font-weight="bold" text-anchor="middle" fill="${bg}">${initials}</text>
</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
