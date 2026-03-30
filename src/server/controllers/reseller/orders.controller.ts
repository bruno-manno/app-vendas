import type { SessionUser } from "@/lib/auth";
import { assertSelfAccess, getActorStoreId } from "@/server/auth/permissions";
import { parsePagination } from "@/server/http/pagination";
import { createOrderForReseller, getResellerOrders } from "@/server/services/order.service";
import { parseJsonBody } from "@/server/validation/request";
import { idempotencyKeySchema } from "@/server/validation/schemas";
import { checkoutSchema } from "@/server/validation/schemas";

export async function postResellerCheckout(request: Request, user: SessionUser) {
  const body = checkoutSchema.parse(await parseJsonBody(request));
  const headerKey = request.headers.get("idempotency-key");
  const resolvedIdempotencyKey = body.idempotencyKey ?? headerKey ?? "";
  const idempotencyKey = idempotencyKeySchema.parse(resolvedIdempotencyKey);
  assertSelfAccess(user, user.id);
  const storeId = getActorStoreId(user);
  return createOrderForReseller(storeId, user.id, body.items, {
    idempotencyKey,
  });
}

export async function listResellerOrders(request: Request, user: SessionUser) {
  assertSelfAccess(user, user.id);
  const storeId = getActorStoreId(user);
  const pagination = parsePagination(request.url);
  return getResellerOrders(storeId, user.id, {
    skip: pagination.skip,
    take: pagination.limit,
  });
}
