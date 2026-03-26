import { z } from "zod";
import { fail, ok } from "@/lib/api";
import { withAdminRoute } from "@/lib/api/withRole";
import { setOrderStatus } from "@/server/services/order.service";
import { parseJsonBody } from "@/server/validation/request";
import { orderStatusPatchSchema } from "@/server/validation/schemas";
import { zodFirstErrorMessage } from "@/server/validation/zod-helpers";

export const PATCH = withAdminRoute(async (request, context) => {
  try {
    const { status } = orderStatusPatchSchema.parse(await parseJsonBody(request));
    const { id } = await context.params;

    const order = await setOrderStatus(id, status);

    return ok(order);
  } catch (error) {
    if (error instanceof z.ZodError) return fail(zodFirstErrorMessage(error), 400);
    if (error instanceof Error) {
      return fail(error.message, 400);
    }
    return fail("Erro inesperado", 500);
  }
});
