import { mapRouteError, ok } from "@/lib/api";
import { withAdminRoute } from "@/server/http/withRole";
import { adminCreateProduct, listAdminCatalog } from "@/server/controllers/admin/products.controller";
import { zodFirstErrorMessage } from "@/server/validation/zod-helpers";

export const GET = withAdminRoute(async (request, _context, user) => {
  const products = await listAdminCatalog(request, user);
  return ok(products);
});

export const POST = withAdminRoute(async (request, _context, user) => {
  try {
    const product = await adminCreateProduct(request, user);
    return ok(product, 201);
  } catch (error) {
    return mapRouteError(error, {
      request,
      zodMessage: zodFirstErrorMessage,
      fallbackMessage: "Não foi possível criar o produto.",
    });
  }
});
