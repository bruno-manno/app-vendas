import { z } from "zod";
import { fail, mapAuthError, ok } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { createProductWithVariants } from "@/server/services/product.service";
import { createProductSchema } from "@/server/validation/schemas";
import { zodFirstErrorMessage } from "@/server/validation/zod-helpers";

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const body = createProductSchema.parse(await request.json());

    const product = await createProductWithVariants({
      name: body.name,
      description: body.description,
      imageUrl: body.imageUrl,
      variants: body.variants,
    });

    return ok(product, 201);
  } catch (error) {
    if (error instanceof z.ZodError) return fail(zodFirstErrorMessage(error), 400);
    if (error instanceof Error && !["UNAUTHORIZED", "FORBIDDEN"].includes(error.message)) {
      return fail(error.message, 400);
    }
    return mapAuthError(error);
  }
}
