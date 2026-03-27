import { ok } from "@/lib/api";
import { withResellerRoute } from "@/lib/api/withRole";
import { getStoreId } from "@/lib/auth";
import { parsePagination } from "@/server/http/pagination";
import { getResellerPaymentHistory } from "@/server/services/balance.service";

export const GET = withResellerRoute(async (request, _context, user) => {
  const storeId = getStoreId(user);
  const pagination = parsePagination(request.url);
  const payments = await getResellerPaymentHistory(storeId, user.id, {
    skip: pagination.skip,
    take: pagination.limit,
  });
  return ok(payments);
});
