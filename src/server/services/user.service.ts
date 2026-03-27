import { findResellers } from "@/server/repositories/user.repository";

export async function listResellers(storeId: string, pagination: { skip: number; take: number }) {
  return findResellers(storeId, pagination);
}
