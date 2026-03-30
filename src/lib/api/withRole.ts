import { applyRequestIdHeader, mapRouteError } from "@/lib/api";
import { requireAdmin, requireReseller } from "@/lib/auth";
import { fail } from "@/lib/api";
import { logWarn, withRequestLogPayload } from "@/lib/logger";
import { checkRateLimit } from "@/server/http/rate-limit";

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

function isMutationMethod(method: string) {
  return method !== "GET" && method !== "HEAD" && method !== "OPTIONS";
}

function hasAllowedOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  const host = request.headers.get("host");
  if (!host) return false;
  try {
    const originUrl = new URL(origin);
    return originUrl.host === host;
  } catch {
    return false;
  }
}

export function withAdminRoute(handler: AdminHandler) {
  return async function adminRoute(request: Request, context: RouteContext) {
    try {
      if (isMutationMethod(request.method) && !hasAllowedOrigin(request)) {
        return fail("Origem não permitida.", 403, "FORBIDDEN");
      }
      const rate = checkRateLimit(request, { keyPrefix: "admin" });
      if (!rate.allowed) {
        logWarn(
          "rate_limit.blocked",
          withRequestLogPayload(request, {
            scope: "admin",
            path: new URL(request.url).pathname,
          }),
        );
        return applyRequestIdHeader(
          fail("Muitas requisições. Tente novamente em instantes.", 429, "TOO_MANY_REQUESTS"),
          request,
        );
      }
      const user = await requireAdmin();
      return applyRequestIdHeader(await handler(request, context, user), request);
    } catch (error) {
      return mapRouteError(error, { request });
    }
  };
}

export function withResellerRoute(handler: ResellerHandler) {
  return async function resellerRoute(request: Request, context: RouteContext) {
    try {
      if (isMutationMethod(request.method) && !hasAllowedOrigin(request)) {
        return fail("Origem não permitida.", 403, "FORBIDDEN");
      }
      const rate = checkRateLimit(request, { keyPrefix: "reseller" });
      if (!rate.allowed) {
        logWarn(
          "rate_limit.blocked",
          withRequestLogPayload(request, {
            scope: "reseller",
            path: new URL(request.url).pathname,
          }),
        );
        return applyRequestIdHeader(
          fail("Muitas requisições. Tente novamente em instantes.", 429, "TOO_MANY_REQUESTS"),
          request,
        );
      }
      const user = await requireReseller();
      return applyRequestIdHeader(await handler(request, context, user), request);
    } catch (error) {
      return mapRouteError(error, { request });
    }
  };
}
