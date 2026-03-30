import type { SessionUser } from "@/lib/auth";
import { getStoreId } from "@/lib/auth";
import { parsePagination } from "@/server/http/pagination";
import { createOrderForReseller, getResellerOrders } from "@/server/services/order.service";
import { parseJsonBody } from "@/server/validation/request";
import { checkoutSchema } from "@/server/validation/schemas";

export async function postResellerCheckout(request: Request, user: SessionUser) {
  const body = checkoutSchema.parse(await parseJsonBody(request));
  const storeId = getStoreId(user);
  return createOrderForReseller(storeId, user.id, body.items, {
    idempotencyKey: body.idempotencyKey,
  });
}

export async function listResellerOrders(request: Request, user: SessionUser) {
  const storeId = getStoreId(user);
  const pagination = parsePagination(request.url);
  return getResellerOrders(storeId, user.id, {
    skip: pagination.skip,
    take: pagination.limit,
  });
}
