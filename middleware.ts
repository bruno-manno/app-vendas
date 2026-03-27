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

function applySecurityHeaders(response: NextResponse) {
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  response.headers.set("Cross-Origin-Resource-Policy", "same-origin");
  response.headers.set("Content-Security-Policy", "default-src 'self'; img-src 'self' data: blob:; object-src 'none'; frame-ancestors 'none'; base-uri 'self';");
  if (process.env.NODE_ENV === "production") {
    response.headers.set("Strict-Transport-Security", "max-age=63072000; includeSubDomains; preload");
  }
}

function expectedRoleForPath(pathname: string): Role | null {
  if (pathname.startsWith("/api/admin/")) return "ADMIN";
  if (pathname.startsWith("/api/reseller/")) return "RESELLER";
  return null;
}

export function middleware(request: NextRequest) {
  const expectedRole = expectedRoleForPath(request.nextUrl.pathname);
  if (!expectedRole) {
    const response = NextResponse.next();
    applySecurityHeaders(response);
    return response;
  }

  const token = request.cookies.get(AUTH_COOKIE)?.value;
  if (!token) return unauthorized();

  const payload = verifyToken(token);
  if (!payload?.role) return unauthorized();

  if (payload.role !== expectedRole) return forbidden();
  const response = NextResponse.next();
  applySecurityHeaders(response);
  return response;
}

export const config = {
  matcher: ["/api/admin/:path*", "/api/reseller/:path*"],
};
