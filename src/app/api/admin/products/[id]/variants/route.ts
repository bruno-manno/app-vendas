import { mapRouteError, ok } from "@/lib/api";
import { withAdminRoute } from "@/lib/api/withRole";
import { getStoreId } from "@/lib/auth";
import { upsertProductVariants } from "@/server/services/product.service";
import { parseJsonBody } from "@/server/validation/request";
import { idParamSchema, variantsUpsertSchema } from "@/server/validation/schemas";
import { zodFirstErrorMessage } from "@/server/validation/zod-helpers";

export const POST = withAdminRoute(async (request, context, user) => {
  try {
    const { variants } = variantsUpsertSchema.parse(await parseJsonBody(request));
    const { id } = idParamSchema.parse(await context.params);
    const storeId = getStoreId(user);

    const updated = await upsertProductVariants(storeId, id, variants);

    return ok(updated);
  } catch (error) {
    return mapRouteError(error, {
      request,
      zodMessage: zodFirstErrorMessage,
      fallbackMessage: "Não foi possível atualizar as variantes.",
    });
  }
});
