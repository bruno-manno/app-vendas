import { OrderStatus } from "@prisma/client";
import { AppError } from "@/core/errors";
import type { SessionUser } from "@/lib/auth";
import { getActorStoreId } from "@/server/auth/permissions";
import { parsePagination } from "@/server/http/pagination";
import {
  getAdminOrderById,
  getAdminOrders,
  setOrderStatus,
  type AdminOrderListFilters,
} from "@/server/services/order.service";
import { parseJsonBody } from "@/server/validation/request";
import { idParamSchema, orderStatusPatchSchema } from "@/server/validation/schemas";

function parseOrderListFilters(url: URL): AdminOrderListFilters {
  const filters: AdminOrderListFilters = {};
  const statusParam = url.searchParams.get("status");
  if (statusParam && (Object.values(OrderStatus) as string[]).includes(statusParam)) {
    filters.status = statusParam as OrderStatus;
  }
  const resellerId = url.searchParams.get("resellerId");
  if (resellerId?.trim()) {
    filters.resellerId = resellerId.trim();
  }
  const from = url.searchParams.get("from");
  const to = url.searchParams.get("to");
  if (from) {
    const d = new Date(from);
    if (!Number.isNaN(d.getTime())) filters.from = d;
  }
  if (to) {
    const d = new Date(to);
    if (!Number.isNaN(d.getTime())) filters.to = d;
  }
  return filters;
}

export async function listAdminOrders(request: Request, user: SessionUser) {
  const storeId = getActorStoreId(user);
  const pagination = parsePagination(request.url);
  const filters = parseOrderListFilters(new URL(request.url));
  return getAdminOrders(
    storeId,
    {
      skip: pagination.skip,
      take: pagination.limit,
    },
    filters,
  );
}

export async function getAdminOrder(_request: Request, orderId: string, user: SessionUser) {
  const storeId = getActorStoreId(user);
  const order = await getAdminOrderById(storeId, orderId);
  if (!order) {
    return null;
  }
  return order;
}

export async function patchAdminOrderStatus(request: Request, orderId: string, user: SessionUser) {
  const { status, force } = orderStatusPatchSchema.parse(await parseJsonBody(request));
  if (!force && status === OrderStatus.RECEIVED) {
    throw new AppError("BAD_REQUEST", "Somente a vendedora pode marcar como recebido.");
  }
  const storeId = getActorStoreId(user);
  return setOrderStatus(storeId, orderId, status, undefined, { forceTransition: Boolean(force) });
}

export function parseOrderIdParams(raw: Record<string, string>) {
  return idParamSchema.parse(raw);
}
