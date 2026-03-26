import { z } from "zod";
import { fail, ok } from "@/lib/api";
import { withAdminRoute } from "@/lib/api/withRole";
import { getStoreId } from "@/lib/auth";
import { updateProductImage } from "@/server/services/product.service";
import { parseJsonBody } from "@/server/validation/request";
import { productImageSchema } from "@/server/validation/schemas";
import { zodFirstErrorMessage } from "@/server/validation/zod-helpers";

export const POST = withAdminRoute(async (request, context, user) => {
  try {
    const { imageUrl } = productImageSchema.parse(await parseJsonBody(request));
    const { id } = await context.params;
    const storeId = getStoreId(user);

    const product = await updateProductImage(storeId, id, imageUrl);

    return ok(product);
  } catch (error) {
    if (error instanceof z.ZodError) return fail(zodFirstErrorMessage(error), 400);
    return fail("Não foi possível atualizar a imagem.", 400);
  }
});
