import { z } from "zod";
import { fail, ok } from "@/lib/api";
import { withAdminRoute } from "@/lib/api/withRole";
import { updateProductById } from "@/server/services/product.service";
import { parseJsonBody } from "@/server/validation/request";
import { updateProductSchema } from "@/server/validation/schemas";
import { zodFirstErrorMessage } from "@/server/validation/zod-helpers";

export const PATCH = withAdminRoute(async (request, context) => {
  try {
    const body = updateProductSchema.parse(await parseJsonBody(request));
    const { id } = await context.params;

    const product = await updateProductById(id, body);

    return ok(product);
  } catch (error) {
    if (error instanceof z.ZodError) return fail(zodFirstErrorMessage(error), 400);
    return fail("Não foi possível atualizar o produto.", 400);
  }
});
