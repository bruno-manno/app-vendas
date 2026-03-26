import { z } from "zod";
import { fail, ok } from "@/lib/api";
import { withAdminRoute } from "@/lib/api/withRole";
import { adjustVariantStock } from "@/server/services/variant.service";
import { parseJsonBody } from "@/server/validation/request";
import { variantStockPatchSchema } from "@/server/validation/schemas";
import { zodFirstErrorMessage } from "@/server/validation/zod-helpers";

export const PATCH = withAdminRoute(async (request, context) => {
  try {
    const body = variantStockPatchSchema.parse(await parseJsonBody(request));
    const { id } = await context.params;

    const variant = await adjustVariantStock(id, body.action, body.quantity);

    return ok(variant);
  } catch (error) {
    if (error instanceof z.ZodError) return fail(zodFirstErrorMessage(error), 400);
    if (error instanceof Error) {
      return fail(error.message, 400);
    }
    return fail("Erro inesperado", 500);
  }
});
