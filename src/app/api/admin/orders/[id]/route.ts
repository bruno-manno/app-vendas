import { fail, mapRouteError, ok } from "@/lib/api";
import { withAdminRoute } from "@/server/http/withRole";
import { getAdminOrder, parseOrderIdParams } from "@/server/controllers/admin/orders.controller";

export const GET = withAdminRoute(async (request, context, user) => {
  try {
    const { id } = parseOrderIdParams(await context.params);
    const order = await getAdminOrder(request, id, user);
    if (!order) {
      return fail("Pedido não encontrado", 404);
    }
    return ok(order);
  } catch (error) {
    return mapRouteError(error, {
      request,
      fallbackMessage: "Não foi possível carregar o pedido.",
    });
  }
});
