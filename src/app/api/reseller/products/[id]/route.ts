import { mapRouteError, ok } from "@/lib/api";
import { withResellerRoute } from "@/server/http/withRole";
import { getResellerProductById } from "@/server/controllers/reseller/product.controller";
import { parseProductIdParams } from "@/server/controllers/admin/products.controller";

export const GET = withResellerRoute(async (_request, context, user) => {
  try {
    const { id } = parseProductIdParams(await context.params);
    const product = await getResellerProductById(user, id);
    return ok(product);
  } catch (error) {
    return mapRouteError(error, {
      fallbackMessage: "Não foi possível carregar o produto.",
    });
  }
});
