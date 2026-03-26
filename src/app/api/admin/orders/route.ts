import { ok } from "@/lib/api";
import { withAdminRoute } from "@/lib/api/withRole";
import { getAdminOrders } from "@/server/services/order.service";

export const GET = withAdminRoute(async () => {
  const orders = await getAdminOrders();
  return ok(orders);
});
