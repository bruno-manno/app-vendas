import type { VariantDraft } from "@/components/admin/products/types";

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
