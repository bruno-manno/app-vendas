import type { ResellerCartItem } from "@/lib/types";

const STORAGE_KEY = "appvendas_shared_catalog_cart_v1";

export const SHARED_CATALOG_CART_CHANGED_EVENT = "appvendas-shared-catalog-cart-changed";

type Stored = { resellerSlug: string; lines: ResellerCartItem[] };

function notify(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(SHARED_CATALOG_CART_CHANGED_EVENT));
}

function isCartLine(row: unknown): row is ResellerCartItem {
  if (!row || typeof row !== "object") return false;
  const r = row as Record<string, unknown>;
  const productId = typeof r.productId === "string" ? r.productId.trim() : "";
  const variantId = typeof r.variantId === "string" ? r.variantId.trim() : "";
  return (
    productId.length > 0 &&
    variantId.length > 0 &&
    typeof r.productName === "string" &&
    typeof r.size === "string" &&
    typeof r.color === "string" &&
    typeof r.unitPrice === "number" &&
    typeof r.quantity === "number" &&
    r.quantity > 0
  );
}

function read(): Stored {
  if (typeof window === "undefined") return { resellerSlug: "", lines: [] };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { resellerSlug: "", lines: [] };
    const data = JSON.parse(raw) as unknown;
    if (!data || typeof data !== "object") return { resellerSlug: "", lines: [] };
    const o = data as Record<string, unknown>;
    const slug = typeof o.resellerSlug === "string" ? o.resellerSlug.trim() : "";
    const linesRaw = Array.isArray(o.lines) ? o.lines : [];
    const lines = linesRaw.filter(isCartLine).map((line) => ({
      ...line,
      productId: line.productId.trim(),
      variantId: line.variantId.trim(),
    }));
    return { resellerSlug: slug, lines };
  } catch {
    return { resellerSlug: "", lines: [] };
  }
}

function write(stored: Stored): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
  notify();
}

/** Linhas do carrinho desta revendedora (outro slug → lista vazia). */
export function loadSharedCatalogCart(resellerSlug: string): ResellerCartItem[] {
  const s = read();
  if (s.resellerSlug !== resellerSlug) return [];
  return s.lines;
}

export function addToSharedCatalogCart(resellerSlug: string, line: ResellerCartItem): ResellerCartItem[] {
  let s = read();
  if (s.resellerSlug !== resellerSlug) {
    s = { resellerSlug, lines: [] };
  }
  const idx = s.lines.findIndex((e) => e.variantId === line.variantId);
  if (idx === -1) {
    s.lines = [...s.lines, line];
  } else {
    s.lines = [...s.lines];
    s.lines[idx] = { ...s.lines[idx], quantity: s.lines[idx].quantity + line.quantity };
  }
  write(s);
  return s.lines;
}

export function setSharedCatalogCartQuantity(
  resellerSlug: string,
  variantId: string,
  quantity: number,
): ResellerCartItem[] {
  const s = read();
  if (s.resellerSlug !== resellerSlug) return [];
  if (quantity <= 0) {
    const next = s.lines.filter((e) => e.variantId !== variantId);
    write({ resellerSlug, lines: next });
    return next;
  }
  const next = s.lines.map((e) => (e.variantId === variantId ? { ...e, quantity } : e));
  write({ resellerSlug, lines: next });
  return next;
}

export function removeSharedCatalogLine(resellerSlug: string, variantId: string): ResellerCartItem[] {
  const s = read();
  if (s.resellerSlug !== resellerSlug) return [];
  const next = s.lines.filter((e) => e.variantId !== variantId);
  write({ resellerSlug, lines: next });
  return next;
}

export function clearSharedCatalogCart(resellerSlug: string): void {
  const s = read();
  if (s.resellerSlug !== resellerSlug) return;
  write({ resellerSlug, lines: [] });
}
