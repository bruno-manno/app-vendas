import { AppError } from "@/core/errors";

/** Ensures a loaded row belongs to the authenticated tenant (defense in depth vs session storeId). */
export function assertSameStore(sessionStoreId: string, rowStoreId: string | null | undefined) {
  if (rowStoreId != null && rowStoreId !== sessionStoreId) {
    throw new AppError("FORBIDDEN", "Acesso negado.", { expose: true });
  }
}
