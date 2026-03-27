import { mapRouteError, ok } from "@/lib/api";
import { withAdminRoute } from "@/lib/api/withRole";
import { getStoreId } from "@/lib/auth";
import { setOrderStatus } from "@/server/services/order.service";
import { parseJsonBody } from "@/server/validation/request";
import { idParamSchema, orderStatusPatchSchema } from "@/server/validation/schemas";
import { zodFirstErrorMessage } from "@/server/validation/zod-helpers";

export const PATCH = withAdminRoute(async (request, context, user) => {
  try {
    const { status } = orderStatusPatchSchema.parse(await parseJsonBody(request));
    const { id } = idParamSchema.parse(await context.params);
    const storeId = getStoreId(user);

    const order = await setOrderStatus(storeId, id, status);

    return ok(order);
  } catch (error) {
    return mapRouteError(error, {
      request,
      zodMessage: zodFirstErrorMessage,
      fallbackMessage: "Não foi possível atualizar o status do pedido.",
    });
  }
});
