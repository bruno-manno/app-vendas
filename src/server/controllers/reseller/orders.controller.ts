import type { SessionUser } from "@/lib/auth";
import { AppError } from "@/core/errors";
import { assertSelfAccess, getActorStoreId } from "@/server/auth/permissions";
import { parsePagination } from "@/server/http/pagination";
import { findResellerOrderById } from "@/server/repositories/order.repository";
import { getResellerOrders, setOrderStatus } from "@/server/services/order.service";
import { parseJsonBody } from "@/server/validation/request";
import { resellerCancelSchema } from "@/server/validation/schemas";
import { OrderStatus } from "@prisma/client";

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

export async function cancelResellerOrder(request: Request, user: SessionUser, orderId: string) {
  assertSelfAccess(user, user.id);
  const storeId = getActorStoreId(user);
  const current = await findResellerOrderById(storeId, user.id, orderId);
  if (!current) {
    throw new AppError("NOT_FOUND", "Pedido não encontrado.");
  }
  if (current.status !== OrderStatus.PAID) {
    throw new AppError("CONFLICT", "Apenas pedidos pagos podem ser cancelados.");
  }
  const body = resellerCancelSchema.parse(await parseJsonBody(request));
  const mappedReason =
    body.reason === "OUTRO" ? body.customReason ?? "Outro" : body.reason.replaceAll("_", " ");
  return setOrderStatus(storeId, orderId, OrderStatus.CANCELLED, mappedReason);
}

export async function markResellerOrderAsReceived(user: SessionUser, orderId: string) {
  assertSelfAccess(user, user.id);
  const storeId = getActorStoreId(user);
  const current = await findResellerOrderById(storeId, user.id, orderId);
  if (!current) {
    throw new AppError("NOT_FOUND", "Pedido não encontrado.");
  }
  if (current.status !== OrderStatus.SHIPPED) {
    throw new AppError("CONFLICT", "Somente pedidos enviados podem ser marcados como recebidos.");
  }
  return setOrderStatus(storeId, orderId, OrderStatus.RECEIVED);
}
