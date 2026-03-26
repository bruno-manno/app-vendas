import { fail, mapAuthError, ok } from "@/lib/api";
import { requireAuth } from "@/lib/auth";
import { getCatalogProducts } from "@/server/services/product.service";
import { catalogQuerySchema } from "@/server/validation/schemas";
import { zodFirstErrorMessage } from "@/server/validation/zod-helpers";

export async function GET(request: Request) {
  try {
    await requireAuth();

    const { searchParams } = new URL(request.url);
    const parsed = catalogQuerySchema.safeParse({
      name: searchParams.get("name") ?? "",
      size: searchParams.get("size") ?? "",
      color: searchParams.get("color") ?? "",
    });
    if (!parsed.success) {
      return fail(zodFirstErrorMessage(parsed.error), 400);
    }
    const name = parsed.data.name.trim();
    const size = parsed.data.size.trim();
    const color = parsed.data.color.trim();

    const products = await getCatalogProducts({ name, size, color });

    return ok(products);
  } catch (error) {
    return mapAuthError(error);
  }
}
