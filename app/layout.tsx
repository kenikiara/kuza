import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kuza — From idea to online store, in minutes",
  description:
    "Kuza turns a description or a design image into a live, SEO-ready ecommerce website with M-Pesa payments built in. No code, no jargon.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased">{children}</body>
    </html>
  );
}
