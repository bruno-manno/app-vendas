import { z } from "zod";
import { UserRole } from "@prisma/client";
import { db } from "@/server/db/client";
import { fail, mapAuthError, ok } from "@/lib/api";
import { requireRole } from "@/lib/auth";

const updateProductSchema = z.object({
  name: z.string().min(2).optional(),
  description: z.string().nullable().optional(),
  imageUrl: z.string().nullable().optional(),
  isActive: z.boolean().optional(),
});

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
    if (error instanceof z.ZodError) return fail("Invalid payload", 400);
    return mapAuthError(error);
  }
}
