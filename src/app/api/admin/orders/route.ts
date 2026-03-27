import { ok } from "@/lib/api";
import { withAdminRoute } from "@/lib/api/withRole";
import { getStoreId } from "@/lib/auth";
import { parsePagination } from "@/server/http/pagination";
import { getAdminOrders } from "@/server/services/order.service";

export const GET = withAdminRoute(async (request, _context, user) => {
  const storeId = getStoreId(user);
  const pagination = parsePagination(request.url);
  const orders = await getAdminOrders(storeId, {
    skip: pagination.skip,
    take: pagination.limit,
  });
  return ok(orders);
});
