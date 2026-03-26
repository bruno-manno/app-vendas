import { mapAuthError } from "@/lib/api";
import { requireAdmin, requireReseller } from "@/lib/auth";

type RouteContext = { params: Promise<Record<string, string>> };

type AdminHandler = (
  request: Request,
  context: RouteContext,
  user: Awaited<ReturnType<typeof requireAdmin>>,
) => Promise<Response>;
type ResellerHandler = (
  request: Request,
  context: RouteContext,
  user: Awaited<ReturnType<typeof requireReseller>>,
) => Promise<Response>;

export function withAdminRoute(handler: AdminHandler) {
  return async function adminRoute(request: Request, context: RouteContext) {
    try {
      const user = await requireAdmin();
      return await handler(request, context, user);
    } catch (error) {
      return mapAuthError(error);
    }
  };
}

export function withResellerRoute(handler: ResellerHandler) {
  return async function resellerRoute(request: Request, context: RouteContext) {
    try {
      const user = await requireReseller();
      return await handler(request, context, user);
    } catch (error) {
      return mapAuthError(error);
    }
  };
}
