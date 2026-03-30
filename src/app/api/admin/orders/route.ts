import { ok } from "@/lib/api";
import { withAdminRoute } from "@/server/http/withRole";
import { listAdminOrders } from "@/server/controllers/admin/orders.controller";

export const GET = withAdminRoute(async (request, _context, user) => {
  const orders = await listAdminOrders(request, user);
  return ok(orders);
});
