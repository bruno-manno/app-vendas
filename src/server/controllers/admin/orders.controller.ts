import type { SessionUser } from "@/lib/auth";
import { getActorStoreId } from "@/server/auth/permissions";
import { parsePagination } from "@/server/http/pagination";
import { getAdminOrders, setOrderStatus } from "@/server/services/order.service";
import { parseJsonBody } from "@/server/validation/request";
import { idParamSchema, orderStatusPatchSchema } from "@/server/validation/schemas";

export async function listAdminOrders(request: Request, user: SessionUser) {
  const storeId = getActorStoreId(user);
  const pagination = parsePagination(request.url);
  return getAdminOrders(storeId, {
    skip: pagination.skip,
    take: pagination.limit,
  });
}

export async function patchAdminOrderStatus(request: Request, orderId: string, user: SessionUser) {
  const { status } = orderStatusPatchSchema.parse(await parseJsonBody(request));
  const storeId = getActorStoreId(user);
  return setOrderStatus(storeId, orderId, status);
}

export function parseOrderIdParams(raw: Record<string, string>) {
  return idParamSchema.parse(raw);
}
