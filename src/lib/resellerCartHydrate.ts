import type { ResellerCartItem } from "@/lib/types";
import { saveResellerCart } from "@/lib/resellerCartStorage";

export type VariantLabel = {
  size: string;
  color: string;
  productName: string;
  unitPrice: number;
  /** Ausente em respostas antigas; sem isso não limitamos quantidade no cliente. */
  stockQuantity?: number;
};

export async function fetchResellerVariantLabels(
  variantIds: string[],
): Promise<Record<string, VariantLabel>> {
  const ids = [...new Set(variantIds.map((id) => id.trim()).filter(Boolean))];
  if (!ids.length) return {};
  const res = await fetch(
    `/api/reseller/variants/labels?ids=${encodeURIComponent(ids.join(","))}`,
    { cache: "no-store" },
  );
  if (!res.ok) return {};
  const data = (await res.json()) as unknown;
  if (!data || typeof data !== "object") return {};
  return data as Record<string, VariantLabel>;
}

export function mergeCartLinesWithLabels(
  items: ResellerCartItem[],
  labels: Record<string, VariantLabel>,
): ResellerCartItem[] {
  return items.map((line) => {
    const L = labels[line.variantId];
    if (!L) return line;
    return {
      ...line,
      size: L.size,
      color: L.color,
      productName: L.productName,
      unitPrice: L.unitPrice,
    };
  });
}

function snapshotDiffers(a: ResellerCartItem[], b: ResellerCartItem[]): boolean {
  if (a.length !== b.length) return true;
  for (let i = 0; i < a.length; i++) {
    const x = a[i]!;
    const y = b[i]!;
    if (
      x.variantId !== y.variantId ||
      x.productId !== y.productId ||
      x.quantity !== y.quantity ||
      x.size !== y.size ||
      x.color !== y.color ||
      x.productName !== y.productName ||
      x.unitPrice !== y.unitPrice
    ) {
      return true;
    }
  }
  return false;
}

function applyStockCaps(
  items: ResellerCartItem[],
  labels: Record<string, VariantLabel>,
): ResellerCartItem[] {
  const out: ResellerCartItem[] = [];
  for (const line of items) {
    const L = labels[line.variantId];
    if (!L) {
      out.push(line);
      continue;
    }
    const stock =
      typeof L.stockQuantity === "number" && Number.isFinite(L.stockQuantity) ? L.stockQuantity : undefined;
    if (stock === undefined) {
      out.push(line);
      continue;
    }
    if (stock <= 0) {
      continue;
    }
    const q = Math.min(line.quantity, stock);
    out.push(q === line.quantity ? line : { ...line, quantity: q });
  }
  return out;
}

function stockMapFromLabels(labels: Record<string, VariantLabel>): Record<string, number> {
  const m: Record<string, number> = {};
  for (const id of Object.keys(labels)) {
    const s = labels[id]!.stockQuantity;
    if (typeof s === "number" && Number.isFinite(s)) {
      m[id] = s;
    }
  }
  return m;
}

export type HydrateCartResult = {
  items: ResellerCartItem[];
  stockByVariantId: Record<string, number>;
};

/** Alinha cor, tamanho, nome e preço com o banco, limita quantidades ao estoque e remove linhas sem estoque. */
export async function hydrateResellerCartFromServer(items: ResellerCartItem[]): Promise<HydrateCartResult> {
  if (!items.length) {
    return { items, stockByVariantId: {} };
  }
  const labels = await fetchResellerVariantLabels(items.map((i) => i.variantId));
  const merged = mergeCartLinesWithLabels(items, labels);
  const capped = applyStockCaps(merged, labels);
  const stockByVariantId = stockMapFromLabels(labels);

  if (snapshotDiffers(items, capped)) {
    saveResellerCart(capped);
  }

  return { items: capped, stockByVariantId };
}
