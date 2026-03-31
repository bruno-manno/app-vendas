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
  basePrice?: number | null;
  costPrice?: number | null;
  imageUrl?: string | null;
  images: string[];
  variants: AdminProductVariant[];
};

export type VariantDraft = {
  size: string;
  color: string;
  stockQuantity: string;
  resellerPrice: string;
};
