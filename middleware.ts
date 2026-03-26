import jwt from "jsonwebtoken";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const AUTH_COOKIE = "appvendas_token";

type Role = "ADMIN" | "RESELLER";
type TokenPayload = {
  role?: string;
};

function verifyToken(token: string) {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret) return null;

  try {
    return jwt.verify(token, secret) as TokenPayload;
  } catch {
    return null;
  }
}

function unauthorized() {
  return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
}

function forbidden() {
  return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
}

function expectedRoleForPath(pathname: string): Role | null {
  if (pathname.startsWith("/api/admin/")) return "ADMIN";
  if (pathname.startsWith("/api/reseller/")) return "RESELLER";
  return null;
}

export function middleware(request: NextRequest) {
  const expectedRole = expectedRoleForPath(request.nextUrl.pathname);
  if (!expectedRole) return NextResponse.next();

  const token = request.cookies.get(AUTH_COOKIE)?.value;
  if (!token) return unauthorized();

  const payload = verifyToken(token);
  if (!payload?.role) return unauthorized();

  if (payload.role !== expectedRole) return forbidden();
  return NextResponse.next();
}

export const config = {
  matcher: ["/api/admin/:path*", "/api/reseller/:path*"],
};
