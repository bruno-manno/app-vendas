import { mapRouteError, ok } from "@/lib/api";
import { withResellerRoute } from "@/server/http/withRole";
import {
  cancelResellerOrder,
  getResellerOrderDetail,
  markResellerOrderAsReceived,
} from "@/server/controllers/reseller/orders.controller";
import { parseProductIdParams } from "@/server/controllers/admin/products.controller";

export const GET = withResellerRoute(async (_request, context, user) => {
  try {
    const { id } = parseProductIdParams(await context.params);
    const order = await getResellerOrderDetail(user, id);
    return ok(order);
  } catch (error) {
    return mapRouteError(error, {
      fallbackMessage: "Não foi possível carregar o pedido.",
    });
  }
});

export const PATCH = withResellerRoute(async (request, context, user) => {
  try {
    const { id } = parseProductIdParams(await context.params);
    const body = (await request.clone().json().catch(() => ({}))) as { action?: string };
    const order =
      body.action === "received"
        ? await markResellerOrderAsReceived(user, id)
        : await cancelResellerOrder(request, user, id);
    return ok(order);
  } catch (error) {
    return mapRouteError(error, {
      fallbackMessage: "Erro ao atualizar pedido",
    });
  }
});
