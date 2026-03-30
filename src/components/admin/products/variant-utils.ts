import type { VariantDraft } from "@/components/admin/products/types";

export function emptyVariantRow(): VariantDraft {
  return {
    size: "",
    color: "",
    stockQuantity: "0",
    resellerPrice: "0",
  };
}

export function parseVariantRows(rows: VariantDraft[]) {
  return rows
    .map((row) => ({
      size: row.size.trim(),
      color: row.color.trim(),
      stockQuantity: Number.parseInt(row.stockQuantity, 10),
      resellerPrice: Number.parseFloat(String(row.resellerPrice).replace(",", ".")),
    }))
    .filter((row) => row.size.length > 0 && row.color.length > 0);
}
