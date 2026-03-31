import type { SessionUser } from "@/lib/auth";
import { assertSelfAccess, getActorStoreId } from "@/server/auth/permissions";
import { parsePagination } from "@/server/http/pagination";
import { getResellerOrders } from "@/server/services/order.service";

export async function listResellerOrders(request: Request, user: SessionUser) {
  assertSelfAccess(user, user.id);
  const storeId = getActorStoreId(user);
  const pagination = parsePagination(request.url);
  return getResellerOrders(storeId, user.id, {
    skip: pagination.skip,
    take: pagination.limit,
  });
}
