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
      <body className="antialiased">{children}</body>
    </html>
  );
}
