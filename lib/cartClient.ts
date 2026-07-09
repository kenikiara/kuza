"use client";

// Per-store cart persisted in localStorage. Components listen for the
// "kuza-cart" event to stay in sync.

import type { CartItem } from "./types";

const key = (slug: string) => `kuza_cart_${slug}`;

export function getCart(slug: string): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(key(slug)) || "[]");
  } catch {
    return [];
  }
}

export function setCart(slug: string, items: CartItem[]) {
  localStorage.setItem(key(slug), JSON.stringify(items));
  window.dispatchEvent(new CustomEvent("kuza-cart", { detail: { slug } }));
}

export function addToCart(slug: string, item: Omit<CartItem, "qty">, qty = 1) {
  const cart = getCart(slug);
  const existing = cart.find((i) => i.productId === item.productId);
  if (existing) existing.qty = Math.min(99, existing.qty + qty);
  else cart.push({ ...item, qty });
  setCart(slug, cart);
}

export function removeFromCart(slug: string, productId: string) {
  setCart(slug, getCart(slug).filter((i) => i.productId !== productId));
}

export function updateQty(slug: string, productId: string, qty: number) {
  const cart = getCart(slug);
  const item = cart.find((i) => i.productId === productId);
  if (item) item.qty = Math.max(1, Math.min(99, qty));
  setCart(slug, cart);
}

export function clearCart(slug: string) {
  setCart(slug, []);
}

export function cartCount(slug: string): number {
  return getCart(slug).reduce((n, i) => n + i.qty, 0);
}

export function cartTotal(slug: string): number {
  return getCart(slug).reduce((n, i) => n + i.price * i.qty, 0);
}
