import type { SessionUser } from "@/lib/auth";
import { AppError } from "@/core/errors";
import { assertSelfAccess, getActorStoreId } from "@/server/auth/permissions";
import { parsePagination } from "@/server/http/pagination";
import { findResellerOrderById } from "@/server/repositories/order.repository";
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

export async function getResellerOrderDetail(user: SessionUser, orderId: string) {
  assertSelfAccess(user, user.id);
  const storeId = getActorStoreId(user);
  const order = await findResellerOrderById(storeId, user.id, orderId);
  if (!order) {
    throw new AppError("NOT_FOUND", "Pedido não encontrado.");
  }
  return order;
}
