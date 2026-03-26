import { ok } from "@/lib/api";
import { withAdminRoute } from "@/lib/api/withRole";
import { getStoreId } from "@/lib/auth";
import { getAdminOrders } from "@/server/services/order.service";

export const GET = withAdminRoute(async (_request, _context, user) => {
  const storeId = getStoreId(user);
  const orders = await getAdminOrders(storeId);
  return ok(orders);
});
