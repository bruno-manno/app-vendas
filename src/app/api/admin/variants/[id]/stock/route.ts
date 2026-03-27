import { mapRouteError, ok } from "@/lib/api";
import { withAdminRoute } from "@/lib/api/withRole";
import { getStoreId } from "@/lib/auth";
import { adjustVariantStock } from "@/server/services/variant.service";
import { parseJsonBody } from "@/server/validation/request";
import { idParamSchema, variantStockPatchSchema } from "@/server/validation/schemas";
import { zodFirstErrorMessage } from "@/server/validation/zod-helpers";

export const PATCH = withAdminRoute(async (request, context, user) => {
  try {
    const body = variantStockPatchSchema.parse(await parseJsonBody(request));
    const { id } = idParamSchema.parse(await context.params);
    const storeId = getStoreId(user);

    const variant = await adjustVariantStock(storeId, id, body.action, body.quantity);

    return ok(variant);
  } catch (error) {
    return mapRouteError(error, {
      request,
      zodMessage: zodFirstErrorMessage,
      fallbackMessage: "Não foi possível ajustar o estoque.",
    });
  }
});
