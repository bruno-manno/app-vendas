import { z } from "zod";
import { UserRole } from "@prisma/client";
import { db } from "@/server/db/client";
import { fail, mapAuthError, ok } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { updateProductSchema } from "@/server/validation/schemas";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireRole(UserRole.ADMIN);
    const body = updateProductSchema.parse(await request.json());
    const { id } = await context.params;

    const product = await db.product.update({
      where: { id },
      data: body,
    });

    return ok(product);
  } catch (error) {
    if (error instanceof z.ZodError) return fail("Payload inválido", 400);
    return mapAuthError(error);
  }
}
