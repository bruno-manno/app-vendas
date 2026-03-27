import { UserRole } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth/session";

/**
 * Reusable authorization helpers for API routes.
 * Throws UNAUTHORIZED / FORBIDDEN — map with mapAuthError in route handlers.
 */
export async function requireAuth() {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("UNAUTHORIZED");
  }
  return user;
}

export async function requireRole(role: UserRole) {
  const user = await requireAuth();
  if (user.role !== role) {
    throw new Error("FORBIDDEN");
  }
  return user;
}

/** ADMIN-only routes under /api/admin/* */
export async function requireAdmin() {
  return requireRole(UserRole.ADMIN);
}

/** RESELLER-only routes under /api/reseller/* */
export async function requireReseller() {
  return requireRole(UserRole.RESELLER);
}
