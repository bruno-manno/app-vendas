import { mapRouteError, ok } from "@/lib/api";
import { withAdminRoute } from "@/server/http/withRole";
import {
  parseVariantIdParams,
  patchVariantStock,
} from "@/server/controllers/admin/variants.controller";
import { zodFirstErrorMessage } from "@/server/validation/zod-helpers";

export const PATCH = withAdminRoute(async (request, context, user) => {
  try {
    const { id } = parseVariantIdParams(await context.params);
    const variant = await patchVariantStock(request, id, user);
    return ok(variant);
  } catch (error) {
    return mapRouteError(error, {
      request,
      zodMessage: zodFirstErrorMessage,
      fallbackMessage: "Não foi possível ajustar o estoque.",
    });
  }
});
