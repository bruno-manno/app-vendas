import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { UserRole } from "@prisma/client";
import { db } from "@/server/db/client";

export const AUTH_COOKIE = "appvendas_token";

export type AuthPayload = {
  userId: string;
  storeId: string;
  role: UserRole;
  email: string;
};

export function signAuthToken(payload: AuthPayload) {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret) throw new Error("JWT_SECRET is not set.");
  return jwt.sign(payload, secret, { expiresIn: "7d" });
}

export function verifyAuthToken(token: string) {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret) throw new Error("JWT_SECRET is not set.");
  return jwt.verify(token, secret) as AuthPayload;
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

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE)?.value;
  if (!token) return null;

  try {
    const payload = verifyAuthToken(token);
    return db.user.findUnique({
      where: { id: payload.userId },
      select: { id: true, name: true, email: true, role: true, storeId: true },
    });
  } catch {
    return null;
  }
}
