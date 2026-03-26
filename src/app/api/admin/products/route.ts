import { z } from "zod";
import { fail, ok } from "@/lib/api";
import { withAdminRoute } from "@/lib/api/withRole";
import { createProductWithVariants } from "@/server/services/product.service";
import { parseJsonBody } from "@/server/validation/request";
import { createProductSchema } from "@/server/validation/schemas";
import { zodFirstErrorMessage } from "@/server/validation/zod-helpers";

export const POST = withAdminRoute(async (request) => {
  try {
    const body = createProductSchema.parse(await parseJsonBody(request));

    const product = await createProductWithVariants({
      name: body.name,
      description: body.description,
      imageUrl: body.imageUrl,
      variants: body.variants,
    });

    return ok(product, 201);
  } catch (error) {
    if (error instanceof z.ZodError) return fail(zodFirstErrorMessage(error), 400);
    if (error instanceof Error) {
      return fail(error.message, 400);
    }
    return fail("Erro inesperado", 500);
  }
});
