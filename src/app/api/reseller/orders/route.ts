import { ok } from "@/lib/api";
import { withResellerRoute } from "@/server/http/withRole";
import { listResellerOrders } from "@/server/controllers/reseller/orders.controller";

export const GET = withResellerRoute(async (request, _context, user) => {
  const orders = await listResellerOrders(request, user);
  return ok(orders);
});
