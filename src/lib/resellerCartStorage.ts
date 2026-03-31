import type { ResellerCartItem } from "@/lib/types";

const STORAGE_KEY = "appvendas_reseller_cart_v1";

function safeParse(raw: string | null): ResellerCartItem[] {
  if (!raw) return [];
  try {
    const data = JSON.parse(raw) as unknown;
    if (!Array.isArray(data)) return [];
    return data.filter(isCartLine);
  } catch {
    return [];
  }
}

function isCartLine(row: unknown): row is ResellerCartItem {
  if (!row || typeof row !== "object") return false;
  const r = row as Record<string, unknown>;
  return (
    typeof r.productId === "string" &&
    typeof r.variantId === "string" &&
    typeof r.productName === "string" &&
    typeof r.size === "string" &&
    typeof r.color === "string" &&
    typeof r.unitPrice === "number" &&
    typeof r.quantity === "number" &&
    r.quantity > 0
  );
}

export function loadResellerCart(): ResellerCartItem[] {
  if (typeof window === "undefined") return [];
  return safeParse(localStorage.getItem(STORAGE_KEY));
}

export function saveResellerCart(items: ResellerCartItem[]): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

/** Merge by variantId: aumenta quantidade se já existir. */
export function addToResellerCart(line: ResellerCartItem): ResellerCartItem[] {
  const prev = loadResellerCart();
  const idx = prev.findIndex((e) => e.variantId === line.variantId);
  let next: ResellerCartItem[];
  if (idx === -1) {
    next = [...prev, line];
  } else {
    next = [...prev];
    next[idx] = { ...next[idx], quantity: next[idx].quantity + line.quantity };
  }
  saveResellerCart(next);
  return next;
}

export function setResellerCartQuantity(variantId: string, quantity: number): ResellerCartItem[] {
  const prev = loadResellerCart();
  if (quantity <= 0) {
    const next = prev.filter((e) => e.variantId !== variantId);
    saveResellerCart(next);
    return next;
  }
  const next = prev.map((e) => (e.variantId === variantId ? { ...e, quantity } : e));
  saveResellerCart(next);
  return next;
}

export function removeResellerCartLine(variantId: string): ResellerCartItem[] {
  const next = loadResellerCart().filter((e) => e.variantId !== variantId);
  saveResellerCart(next);
  return next;
}

export function clearResellerCart(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(STORAGE_KEY);
}
