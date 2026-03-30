import { UserRole } from "@prisma/client";
import { AppError } from "@/core/errors";
import type { SessionUser } from "@/lib/auth";
import { getStoreId } from "@/lib/auth";

export function getActorStoreId(user: SessionUser) {
  return getStoreId(user);
}

export function assertActorRole(user: SessionUser, role: UserRole) {
  if (user.role !== role) {
    throw new AppError("FORBIDDEN", "Acesso negado.");
  }
}

export function assertSelfAccess(user: SessionUser, targetUserId: string) {
  if (user.id !== targetUserId) {
    throw new AppError("FORBIDDEN", "Acesso negado.");
  }
}
