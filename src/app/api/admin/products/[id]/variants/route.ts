import { z } from "zod";
import { UserRole } from "@prisma/client";
import { db } from "@/server/db/client";
import { fail, mapAuthError, ok } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { variantsUpsertSchema } from "@/server/validation/schemas";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireRole(UserRole.ADMIN);
    const { variants } = variantsUpsertSchema.parse(await request.json());
    const { id } = await context.params;

    await db.$transaction(async (tx) => {
      for (const variant of variants) {
        await tx.productVariant.upsert({
          where: {
            productId_size_color: {
              productId: id,
              size: variant.size,
              color: variant.color,
            },
          },
          update: {
            stockQuantity: variant.stockQuantity,
            resellerPrice: variant.resellerPrice,
          },
          create: {
            productId: id,
            size: variant.size,
            color: variant.color,
            stockQuantity: variant.stockQuantity,
            resellerPrice: variant.resellerPrice,
          },
        });
      }
    });

    const updated = await db.product.findUnique({
      where: { id },
      include: { variants: true },
    });

    return ok(updated);
  } catch (error) {
    if (error instanceof z.ZodError) return fail("Payload inválido", 400);
    return mapAuthError(error);
  }
}
