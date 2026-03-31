import type { SessionUser } from "@/lib/auth";
import { AppError } from "@/core/errors";
import { getActorStoreId } from "@/server/auth/permissions";
import { getCatalogProductById } from "@/server/services/product.service";

export async function getResellerProductById(user: SessionUser, productId: string) {
  const storeId = getActorStoreId(user);
  const product = await getCatalogProductById(storeId, productId);
  if (!product) {
    throw new AppError("NOT_FOUND", "Produto não encontrado.");
  }
  return product;
}
