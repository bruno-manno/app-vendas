import { z } from "zod";
import { UserRole } from "@prisma/client";
import { db } from "@/server/db/client";
import { fail, mapAuthError, ok } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { productImageSchema } from "@/server/validation/schemas";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireRole(UserRole.ADMIN);
    const { imageUrl } = productImageSchema.parse(await request.json());
    const { id } = await context.params;

    const product = await db.product.update({
      where: { id },
      data: { imageUrl },
    });

    return ok(product);
  } catch (error) {
    if (error instanceof z.ZodError) return fail("Payload inválido", 400);
    return mapAuthError(error);
  }
}
