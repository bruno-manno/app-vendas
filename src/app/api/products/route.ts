import { mapAuthError, mapRouteError, ok } from "@/lib/api";
import { requireAuth } from "@/lib/auth";
import { listAuthenticatedCatalog } from "@/server/controllers/catalog.controller";
import { zodFirstErrorMessage } from "@/server/validation/zod-helpers";

export async function GET(request: Request) {
  try {
    const user = await requireAuth();
    const products = await listAuthenticatedCatalog(request, user);
    return ok(products);
  } catch (error) {
    if (error instanceof Error && (error.message === "UNAUTHORIZED" || error.message === "FORBIDDEN")) {
      return mapAuthError(error, request);
    }
    return mapRouteError(error, {
      request,
      zodMessage: zodFirstErrorMessage,
      fallbackMessage: "Não foi possível carregar o catálogo.",
    });
  }
}
