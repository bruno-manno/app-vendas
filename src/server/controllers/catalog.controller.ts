import type { SessionUser } from "@/lib/auth";
import { getActorStoreId } from "@/server/auth/permissions";
import { parsePagination } from "@/server/http/pagination";
import { findResellerCatalogDistinctFilterOptions } from "@/server/repositories/product.repository";
import { getCatalogProducts } from "@/server/services/product.service";
import { catalogQuerySchema } from "@/server/validation/schemas";

export async function listAuthenticatedCatalog(request: Request, user: SessionUser) {
  const { searchParams } = new URL(request.url);
  const { name, size, color } = catalogQuerySchema.parse({
    name: searchParams.get("name") ?? "",
    size: searchParams.get("size") ?? "",
    color: searchParams.get("color") ?? "",
  });
  const storeId = getActorStoreId(user);
  const pagination = parsePagination(request.url);
  return getCatalogProducts({ storeId, name, size, color }, {
    skip: pagination.skip,
    take: pagination.limit,
  });
}

export async function getResellerCatalogFilterOptions(user: SessionUser) {
  const storeId = getActorStoreId(user);
  return findResellerCatalogDistinctFilterOptions(storeId);
}
