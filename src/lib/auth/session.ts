import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import type { AdminDefaultHome } from "@prisma/client";
import { UserRole } from "@prisma/client";
import { db } from "@/server/db/client";
import { getJwtAudience, getJwtIssuer, getJwtSecret } from "@/lib/env";

export const AUTH_COOKIE = "appvendas_token";

export type AuthPayload = {
  userId: string;
  storeId: string;
  role: UserRole;
  email: string;
};

/** Shape returned by `getCurrentUser()` (JWT-backed session row). */
export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  storeId: string | null;
  adminDefaultHome: AdminDefaultHome | null;
  resellerSlug?: string | null;
  profileImageUrl?: string | null;
  shareMessage?: string | null;
  twoFactorEnabled?: boolean;
};

export function signAuthToken(payload: AuthPayload) {
  return jwt.sign(payload, getJwtSecret(), {
    expiresIn: "7d",
    algorithm: "HS256",
    issuer: getJwtIssuer(),
    audience: getJwtAudience(),
  });
}

export function verifyAuthToken(token: string) {
  return jwt.verify(token, getJwtSecret(), {
    algorithms: ["HS256"],
    issuer: getJwtIssuer(),
    audience: getJwtAudience(),
  }) as AuthPayload;
}

export async function setAuthCookie(payload: AuthPayload) {
  const cookieStore = await cookies();
  const token = signAuthToken(payload);
  cookieStore.set(AUTH_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearAuthCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(AUTH_COOKIE);
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE)?.value;
  if (!token) return null;

  try {
    const payload = verifyAuthToken(token);
    return db.user.findUnique({
      where: { id: payload.userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        storeId: true,
        adminDefaultHome: true,
        resellerSlug: true,
        profileImageUrl: true,
        shareMessage: true,
        twoFactorEnabled: true,
      },
    });
  } catch {
    return null;
  }
}
