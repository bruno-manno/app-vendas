import { z } from "zod";
import { fail, mapAuthError, ok } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { adjustVariantStock } from "@/server/services/variant.service";
import { variantStockPatchSchema } from "@/server/validation/schemas";
import { zodFirstErrorMessage } from "@/server/validation/zod-helpers";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
    const body = variantStockPatchSchema.parse(await request.json());
    const { id } = await context.params;

    const variant = await adjustVariantStock(id, body.action, body.quantity);

    return ok(variant);
  } catch (error) {
    if (error instanceof z.ZodError) return fail(zodFirstErrorMessage(error), 400);
    if (error instanceof Error && !["UNAUTHORIZED", "FORBIDDEN"].includes(error.message)) {
      return fail(error.message, 400);
    }
    return mapAuthError(error);
  }
}
