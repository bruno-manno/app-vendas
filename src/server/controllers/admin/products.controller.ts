import type { SessionUser } from "@/lib/auth";
import { getActorStoreId } from "@/server/auth/permissions";
import { parsePagination } from "@/server/http/pagination";
import { parseJsonBody } from "@/server/validation/request";
import {
  createProductSchema,
  idParamSchema,
  updateProductSchema,
  variantsUpsertSchema,
} from "@/server/validation/schemas";
import {
  createProductWithVariants,
  deleteProductById,
  getAdminCatalogProducts,
  updateProductById,
  upsertProductVariants,
} from "@/server/services/product.service";

export async function listAdminCatalog(request: Request, user: SessionUser) {
  const storeId = getActorStoreId(user);
  const pagination = parsePagination(request.url);
  return getAdminCatalogProducts(storeId, {
    skip: pagination.skip,
    take: pagination.limit,
  });
}

export async function adminCreateProduct(request: Request, user: SessionUser) {
  const body = createProductSchema.parse(await parseJsonBody(request));
  const storeId = getActorStoreId(user);
  return createProductWithVariants(storeId, {
    name: body.name,
    description: body.description,
    basePrice: body.basePrice ?? null,
    costPrice: body.costPrice ?? null,
    images: body.images,
    variants: body.variants,
  });
}

export async function adminUpdateProduct(request: Request, productId: string, user: SessionUser) {
  const body = updateProductSchema.parse(await parseJsonBody(request));
  const storeId = getActorStoreId(user);
  return updateProductById(storeId, productId, body);
}

export async function adminUpsertProductVariants(request: Request, productId: string, user: SessionUser) {
  const body = variantsUpsertSchema.parse(await parseJsonBody(request));
  const storeId = getActorStoreId(user);
  return upsertProductVariants(storeId, productId, body.variants);
}

export async function adminDeleteProduct(productId: string, user: SessionUser) {
  const storeId = getActorStoreId(user);
  return deleteProductById(storeId, productId);
}

export function parseProductIdParams(raw: Record<string, string>) {
  return idParamSchema.parse(raw);
}
