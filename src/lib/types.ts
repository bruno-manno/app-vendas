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
  /** Preço base (opcional); exibição pode usar preço mínimo das variantes. */
  basePrice?: number | null;
  /** Primeira imagem (capa). */
  imageUrl?: string | null;
  images?: string[];
  variants: ProductVariant[];
};

export type ResellerCartItem = {
  productId: string;
  variantId: string;
  productName: string;
  size: string;
  color: string;
  unitPrice: number;
  quantity: number;
};
