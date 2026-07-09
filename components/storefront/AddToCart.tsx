"use client";

import { useState } from "react";
import { addToCart } from "@/lib/cartClient";

export default function AddToCart({
  slug,
  product,
}: {
  slug: string;
  product: { id: string; name: string; price: number; imageUrl: string };
}) {
  const [added, setAdded] = useState(false);

  return (
    <button
      onClick={() => {
        addToCart(slug, {
          productId: product.id,
          name: product.name,
          price: product.price,
          imageUrl: product.imageUrl,
        });
        setAdded(true);
        setTimeout(() => setAdded(false), 1500);
      }}
      className="w-full px-8 py-3.5 text-base font-bold transition hover:brightness-110 md:w-auto"
      style={{
        background: "var(--sf-primary)",
        color: "var(--sf-primary-text)",
        borderRadius: "var(--sf-radius)",
      }}
    >
      {added ? "✓ Added to cart" : "Add to cart"}
    </button>
  );
}
