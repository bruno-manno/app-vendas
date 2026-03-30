import type { SessionUser } from "@/lib/auth";
import { getStoreId } from "@/lib/auth";
import { parseJsonBody } from "@/server/validation/request";
import {
  createProductSchema,
  idParamSchema,
  productImageSchema,
  updateProductSchema,
  variantsUpsertSchema,
} from "@/server/validation/schemas";
import {
  createProductWithVariants,
  updateProductById,
  updateProductImage,
  upsertProductVariants,
} from "@/server/services/product.service";

export async function adminCreateProduct(request: Request, user: SessionUser) {
  const body = createProductSchema.parse(await parseJsonBody(request));
  const storeId = getStoreId(user);
  return createProductWithVariants(storeId, {
    name: body.name,
    description: body.description,
    imageUrl: body.imageUrl,
    variants: body.variants,
  });
}

export async function adminUpdateProduct(request: Request, productId: string, user: SessionUser) {
  const body = updateProductSchema.parse(await parseJsonBody(request));
  const storeId = getStoreId(user);
  return updateProductById(storeId, productId, body);
}

export async function adminUpdateProductImage(request: Request, productId: string, user: SessionUser) {
  const body = productImageSchema.parse(await parseJsonBody(request));
  const storeId = getStoreId(user);
  return updateProductImage(storeId, productId, body.imageUrl);
}

export async function adminUpsertProductVariants(request: Request, productId: string, user: SessionUser) {
  const body = variantsUpsertSchema.parse(await parseJsonBody(request));
  const storeId = getStoreId(user);
  return upsertProductVariants(storeId, productId, body.variants);
}

export function parseProductIdParams(raw: Record<string, string>) {
  return idParamSchema.parse(raw);
}
