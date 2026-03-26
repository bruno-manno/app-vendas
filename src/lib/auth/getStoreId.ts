type SessionWithStoreId = {
  storeId?: string | null;
};

export function getStoreId(session: SessionWithStoreId) {
  if (!session?.storeId) {
    throw new Error("Store inválida");
  }

  return session.storeId;
}
