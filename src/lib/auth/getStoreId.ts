import { AppError } from "@/core/errors";

type SessionWithStoreId = {
  storeId?: string | null;
};

export function getStoreId(session: SessionWithStoreId) {
  if (!session?.storeId) {
    throw new AppError("UNAUTHORIZED", "Loja inválida para a sessão.");
  }

  return session.storeId;
}
