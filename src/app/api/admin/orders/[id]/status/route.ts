import { mapRouteError, ok } from "@/lib/api";
import { withAdminRoute } from "@/server/http/withRole";
import {
  parseOrderIdParams,
  patchAdminOrderStatus,
} from "@/server/controllers/admin/orders.controller";
import { zodFirstErrorMessage } from "@/server/validation/zod-helpers";

export const PATCH = withAdminRoute(async (request, context, user) => {
  try {
    const { id } = parseOrderIdParams(await context.params);
    const order = await patchAdminOrderStatus(request, id, user);
    return ok(order);
  } catch (error) {
    return mapRouteError(error, {
      request,
      zodMessage: zodFirstErrorMessage,
      fallbackMessage: "Não foi possível atualizar o status do pedido.",
    });
  }
});
