export type ProductVariant = {
  id: string;
  size: string;
  color: string;
  stockQuantity: number;
  resellerPrice: number;
};

export type Product = {
  id: string;
  name: string;
  description?: string | null;
  /** Primeira imagem (capa). */
  imageUrl?: string | null;
  images?: string[];
  variants: ProductVariant[];
};

export type ResellerCartItem = {
  variantId: string;
  productName: string;
  size: string;
  color: string;
  unitPrice: number;
  quantity: number;
};
