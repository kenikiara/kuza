"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { cartCount } from "@/lib/cartClient";

export default function CartLink({ slug }: { slug: string }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const update = () => setCount(cartCount(slug));
    update();
    window.addEventListener("kuza-cart", update);
    return () => window.removeEventListener("kuza-cart", update);
  }, [slug]);

  return (
    <Link
      href={`/s/${slug}/cart`}
      className="relative flex items-center gap-1.5 text-sm font-semibold"
      style={{ color: "var(--sf-text)" }}
    >
      🛒 Cart
      {count > 0 && (
        <span
          className="flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-xs font-bold"
          style={{
            background: "var(--sf-primary)",
            color: "var(--sf-primary-text)",
          }}
        >
          {count}
        </span>
      )}
    </Link>
  );
}
