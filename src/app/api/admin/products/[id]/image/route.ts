import { z } from "zod";
import { UserRole } from "@prisma/client";
import { db } from "@/server/db/client";
import { fail, mapAuthError, ok } from "@/lib/api";
import { requireRole } from "@/lib/auth";

const schema = z.object({
  imageUrl: z.string().min(1),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireRole(UserRole.ADMIN);
    const { imageUrl } = schema.parse(await request.json());
    const { id } = await context.params;

    const product = await db.product.update({
      where: { id },
      data: { imageUrl },
    });

    return ok(product);
  } catch (error) {
    if (error instanceof z.ZodError) return fail("Invalid payload", 400);
    return mapAuthError(error);
  }
}
