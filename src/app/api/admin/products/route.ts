import { z } from "zod";
import { UserRole } from "@prisma/client";
import { fail, mapAuthError, ok } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { createProductWithVariants } from "@/server/services/product.service";
import { createProductSchema } from "@/server/validation/schemas";

export async function POST(request: Request) {
  try {
    await requireRole(UserRole.ADMIN);
    const body = createProductSchema.parse(await request.json());

    const product = await createProductWithVariants({
      name: body.name,
      description: body.description,
      imageUrl: body.imageUrl,
      variants: body.variants,
    });

    return ok(product, 201);
  } catch (error) {
    if (error instanceof z.ZodError) return fail("Payload inválido", 400);
    if (error instanceof Error && !["UNAUTHORIZED", "FORBIDDEN"].includes(error.message)) {
      return fail(error.message, 400);
    }
    return mapAuthError(error);
  }
}
