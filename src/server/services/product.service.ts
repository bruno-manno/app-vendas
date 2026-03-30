import { unlink } from "fs/promises";
import path from "path";
import { AppError } from "@/core/errors";
import {
  createProductWithVariants as createProductWithVariantsRepo,
  findCatalogProducts,
  findProductImageUrl,
  setProductImageUrl,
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
    imageUrl?: string | null;
    variants: CreateVariantInput[];
  },
) {
  if (!input.variants.length) {
    throw new AppError("BAD_REQUEST", "Adicione pelo menos uma variante.");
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
    imageUrl?: string | null;
    isActive?: boolean;
  },
) {
  return updateProductByIdRepo(storeId, productId, input);
}

export async function updateProductImage(storeId: string, productId: string, imageUrl: string) {
  const productBeforeUpdate = await findProductImageUrl(storeId, productId);
  if (!productBeforeUpdate) {
    throw new AppError("NOT_FOUND", "Produto não encontrado.");
  }

  const product = await setProductImageUrl(storeId, productId, imageUrl);

  const previousImageUrl = productBeforeUpdate.imageUrl;
  const shouldDeletePreviousImage =
    typeof previousImageUrl === "string" &&
    previousImageUrl !== imageUrl &&
    previousImageUrl.startsWith(`/uploads/${storeId}/`);

  if (shouldDeletePreviousImage) {
    const relativeFilePath = previousImageUrl.replace(/^\/+/, "");
    const absoluteFilePath = path.join(process.cwd(), "public", relativeFilePath);
    await unlink(absoluteFilePath).catch(() => {
      // Ignore if file does not exist.
    });
  }

  return product;
}

export async function upsertProductVariants(
  storeId: string,
  productId: string,
  variants: CreateVariantInput[],
) {
  return upsertProductVariantsRepo(storeId, productId, variants);
}

export async function getCatalogProducts(
  filters: {
    storeId: string;
    name?: string;
    size?: string;
    color?: string;
  },
  pagination: { skip: number; take: number },
) {
  return findCatalogProducts(filters, pagination);
}
