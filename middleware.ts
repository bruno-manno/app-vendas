import jwt from "jsonwebtoken";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getJwtAudience, getJwtIssuer, getJwtSecret } from "@/lib/env";

const AUTH_COOKIE = "appvendas_token";

type Role = "ADMIN" | "RESELLER";
type TokenPayload = {
  role?: string;
};

function verifyToken(token: string) {
  try {
    return jwt.verify(token, getJwtSecret(), {
      algorithms: ["HS256"],
      issuer: getJwtIssuer(),
      audience: getJwtAudience(),
    }) as TokenPayload;
  } catch {
    return null;
  }
}

function unauthorized() {
  const response = NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  applySecurityHeaders(response);
  return response;
}

function forbidden() {
  const response = NextResponse.json({ error: "Acesso negado" }, { status: 403 });
  applySecurityHeaders(response);
  return response;
}

function redirectToLogin(request: NextRequest) {
  const url = request.nextUrl.clone();
  url.pathname = "/login";
  url.searchParams.set("next", request.nextUrl.pathname + request.nextUrl.search);
  const response = NextResponse.redirect(url);
  applySecurityHeaders(response);
  return response;
}

function applySecurityHeaders(response: NextResponse) {
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  response.headers.set("Cross-Origin-Resource-Policy", "same-origin");
  // img: allow HTTPS for CDNs / S3 / R2 (product images); keep data/blob for previews
  response.headers.set(
    "Content-Security-Policy",
    "default-src 'self'; img-src 'self' data: blob: https:; object-src 'none'; frame-ancestors 'none'; base-uri 'self';",
  );
  if (process.env.NODE_ENV === "production") {
    response.headers.set("Strict-Transport-Security", "max-age=63072000; includeSubDomains; preload");
  }
}

function expectedRoleForPath(pathname: string): Role | null {
  if (pathname.startsWith("/api/admin/")) return "ADMIN";
  if (pathname.startsWith("/api/reseller/")) return "RESELLER";
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return "ADMIN";
  if (pathname === "/reseller" || pathname.startsWith("/reseller/")) return "RESELLER";
  return null;
}

export function middleware(request: NextRequest) {
  const requestId = request.headers.get("x-request-id") ?? request.headers.get("x-correlation-id") ?? crypto.randomUUID();
  const forwardedHeaders = new Headers(request.headers);
  forwardedHeaders.set("x-request-id", requestId);

  const pathname = request.nextUrl.pathname;
  const isApi = pathname.startsWith("/api/");
  const expectedRole = expectedRoleForPath(pathname);
  if (!expectedRole) {
    const response = NextResponse.next({
      request: {
        headers: forwardedHeaders,
      },
    });
    response.headers.set("x-request-id", requestId);
    applySecurityHeaders(response);
    return response;
  }

  const token = request.cookies.get(AUTH_COOKIE)?.value;
  if (!token) {
    const response = isApi ? unauthorized() : redirectToLogin(request);
    response.headers.set("x-request-id", requestId);
    return response;
  }

  const payload = verifyToken(token);
  if (!payload?.role) {
    const response = isApi ? unauthorized() : redirectToLogin(request);
    response.headers.set("x-request-id", requestId);
    return response;
  }

  if (payload.role !== expectedRole) {
    const response = isApi ? forbidden() : redirectToLogin(request);
    response.headers.set("x-request-id", requestId);
    return response;
  }
  const response = NextResponse.next({
    request: {
      headers: forwardedHeaders,
    },
  });
  response.headers.set("x-request-id", requestId);
  applySecurityHeaders(response);
  return response;
}

export const config = {
  matcher: ["/api/:path*", "/admin", "/admin/:path*", "/reseller", "/reseller/:path*"],
};
