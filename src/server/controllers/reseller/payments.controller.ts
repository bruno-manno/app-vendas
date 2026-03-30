import type { SessionUser } from "@/lib/auth";
import { assertSelfAccess, getActorStoreId } from "@/server/auth/permissions";
import { parsePagination } from "@/server/http/pagination";
import { getResellerPaymentHistory } from "@/server/services/balance.service";

export async function listSelfPayments(request: Request, user: SessionUser) {
  assertSelfAccess(user, user.id);
  const storeId = getActorStoreId(user);
  const pagination = parsePagination(request.url);
  return getResellerPaymentHistory(storeId, user.id, {
    skip: pagination.skip,
    take: pagination.limit,
  });
}
