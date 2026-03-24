import { z } from "zod";
import { db } from "@/server/db/client";
import { fail, mapAuthError, ok } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { updateProductSchema } from "@/server/validation/schemas";
import { zodFirstErrorMessage } from "@/server/validation/zod-helpers";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
    const body = updateProductSchema.parse(await request.json());
    const { id } = await context.params;

    const product = await db.product.update({
      where: { id },
      data: body,
    });

    return ok(product);
  } catch (error) {
    if (error instanceof z.ZodError) return fail(zodFirstErrorMessage(error), 400);
    return mapAuthError(error);
  }
}
