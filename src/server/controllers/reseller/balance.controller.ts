import type { SessionUser } from "@/lib/auth";
import { getStoreId } from "@/lib/auth";
import { getResellerBalance } from "@/server/services/balance.service";

export async function getSelfBalance(user: SessionUser) {
  const storeId = getStoreId(user);
  return getResellerBalance(storeId, user.id);
}
