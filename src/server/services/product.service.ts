import { AppError } from "@/core/errors";
import {
  createProductWithVariants as createProductWithVariantsRepo,
  findAdminCatalogProducts,
  findCatalogProductById,
  findCatalogProducts,
  updateProductById as updateProductByIdRepo,
  upsertProductVariants as upsertProductVariantsRepo,
  type CreateVariantInput,
} from "@/server/repositories/product.repository";

export type { CreateVariantInput };

export async function createProductWithVariants(
  storeId: string,
  input: {
    name: string;
    description?: string;
    basePrice?: number | null;
    images: string[];
    variants: CreateVariantInput[];
  },
) {
  if (!input.variants.length) {
    throw new AppError("BAD_REQUEST", "Adicione pelo menos uma variante.");
  }
  if (!input.images.length) {
    throw new AppError("BAD_REQUEST", "Adicione pelo menos uma imagem.");
  }

  const seen = new Set<string>();
  for (const v of input.variants) {
    const key = `${v.size.trim().toLowerCase()}|${v.color.trim().toLowerCase()}`;
    if (seen.has(key)) {
      throw new AppError("BAD_REQUEST", "Há variantes duplicadas (mesmo tamanho e cor).");
    }
    seen.add(key);
  }

  return createProductWithVariantsRepo(storeId, input);
}

export async function updateProductById(
  storeId: string,
  productId: string,
  input: {
    name?: string;
    description?: string | null;
    basePrice?: number | null;
    isActive?: boolean;
    images?: string[];
  },
) {
  return updateProductByIdRepo(storeId, productId, input);
}

export async function upsertProductVariants(
  storeId: string,
  productId: string,
  variants: CreateVariantInput[],
) {
  return upsertProductVariantsRepo(storeId, productId, variants);
}

export type CatalogProductClient = {
  id: string;
  name: string;
  description?: string | null;
  basePrice: number | null;
  imageUrl: string | null;
  images: string[];
  variants: Array<{
    id: string;
    size: string;
    color: string;
    stockQuantity: number;
    resellerPrice: unknown;
  }>;
};

function mapProductRow(p: {
  id: string;
  name: string;
  description: string | null;
  basePrice: unknown;
  images: { url: string; sortOrder: number }[];
  variants: CatalogProductClient["variants"];
}): CatalogProductClient {
  const urls = [...p.images].sort((a, b) => a.sortOrder - b.sortOrder).map((i) => i.url);
  return {
    id: p.id,
    name: p.name,
    description: p.description,
    basePrice: p.basePrice != null ? Number(p.basePrice) : null,
    imageUrl: urls[0] ?? null,
    images: urls,
    variants: p.variants,
  };
}

export async function getCatalogProducts(
  filters: {
    storeId: string;
    name?: string;
    size?: string;
    color?: string;
  },
  pagination: { skip: number; take: number },
): Promise<CatalogProductClient[]> {
  const rows = await findCatalogProducts(filters, pagination);
  return rows.map((p) =>
    mapProductRow({
      ...p,
      basePrice: p.basePrice,
      images: p.images,
      variants: p.variants,
    }),
  );
}

export async function getCatalogProductById(
  storeId: string,
  productId: string,
): Promise<CatalogProductClient | null> {
  const row = await findCatalogProductById(storeId, productId);
  if (!row) return null;
  return mapProductRow({
    ...row,
    basePrice: row.basePrice,
    images: row.images,
    variants: row.variants,
  });
}

export async function getAdminCatalogProducts(
  storeId: string,
  pagination: { skip: number; take: number },
): Promise<CatalogProductClient[]> {
  const rows = await findAdminCatalogProducts(storeId, pagination);
  return rows.map((p) =>
    mapProductRow({
      ...p,
      basePrice: p.basePrice,
      images: p.images,
      variants: p.variants,
    }),
  );
}
