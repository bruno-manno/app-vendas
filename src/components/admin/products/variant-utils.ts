import type { VariantDraft } from "@/components/admin/products/types";

export const DEFAULT_SIZE_OPTIONS = ["PP", "P", "M", "G", "GG", "XG"];
export const DEFAULT_COLOR_OPTIONS = [
  "Preto",
  "Branco",
  "Azul",
  "Vermelho",
  "Verde",
  "Rosa",
  "Amarelo",
];

export function emptyVariantRow(): VariantDraft {
  return {
    size: "",
    color: "",
    stockQuantity: "",
    resellerPrice: "",
  };
}

export function parseVariantRows(rows: VariantDraft[]) {
  return rows
    .map((row) => {
      const stockTrim = row.stockQuantity.trim();
      const priceTrim = row.resellerPrice.trim();
      if (!row.size.trim() || !row.color.trim()) return null;
      const stockQuantity = stockTrim === "" ? NaN : Number.parseInt(stockTrim, 10);
      const resellerPrice =
        priceTrim === "" ? NaN : Number.parseFloat(priceTrim.replace(",", "."));
      return { size: row.size.trim(), color: row.color.trim(), stockQuantity, resellerPrice };
    })
    .filter(
      (row): row is NonNullable<typeof row> =>
        row !== null &&
        !Number.isNaN(row.stockQuantity) &&
        !Number.isNaN(row.resellerPrice) &&
        row.stockQuantity >= 0 &&
        row.resellerPrice >= 0,
    );
}

export function buildVariantRows(
  sizes: string[],
  colors: string[],
  stockQuantity: string,
  resellerPrice: string,
): VariantDraft[] {
  const uniqueSizes = [...new Set(sizes.map((s) => s.trim()).filter(Boolean))];
  const uniqueColors = [...new Set(colors.map((c) => c.trim()).filter(Boolean))];
  if (!uniqueSizes.length || !uniqueColors.length) return [];
  const rows: VariantDraft[] = [];
  for (const size of uniqueSizes) {
    for (const color of uniqueColors) {
      rows.push({ size, color, stockQuantity, resellerPrice });
    }
  }
  return rows;
}
