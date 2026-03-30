/** Admin catalog API shapes (Decimal prices may deserialize as unknown). */
export type AdminProductVariant = {
  id: string;
  size: string;
  color: string;
  stockQuantity: number;
  resellerPrice: unknown;
};

export type AdminCatalogProduct = {
  id: string;
  name: string;
  description: string | null;
  imageUrl?: string | null;
  variants: AdminProductVariant[];
};

export type VariantDraft = {
  size: string;
  color: string;
  stockQuantity: string;
  resellerPrice: string;
};
