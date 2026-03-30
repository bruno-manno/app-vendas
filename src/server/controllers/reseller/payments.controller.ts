import type { SessionUser } from "@/lib/auth";
import { getStoreId } from "@/lib/auth";
import { parsePagination } from "@/server/http/pagination";
import { getResellerPaymentHistory } from "@/server/services/balance.service";

export async function listSelfPayments(request: Request, user: SessionUser) {
  const storeId = getStoreId(user);
  const pagination = parsePagination(request.url);
  return getResellerPaymentHistory(storeId, user.id, {
    skip: pagination.skip,
    take: pagination.limit,
  });
}
