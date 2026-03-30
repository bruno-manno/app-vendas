import { mapRouteError, ok } from "@/lib/api";
import { withAdminRoute } from "@/server/http/withRole";
import {
  adminUpdateProductImage,
  parseProductIdParams,
} from "@/server/controllers/admin/products.controller";
import { zodFirstErrorMessage } from "@/server/validation/zod-helpers";

export const PATCH = withAdminRoute(async (request, context, user) => {
  try {
    const { id } = parseProductIdParams(await context.params);
    const product = await adminUpdateProductImage(request, id, user);
    return ok(product);
  } catch (error) {
    return mapRouteError(error, {
      request,
      zodMessage: zodFirstErrorMessage,
      fallbackMessage: "Não foi possível atualizar a imagem do produto.",
    });
  }
});
