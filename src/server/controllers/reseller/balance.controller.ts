import type { SessionUser } from "@/lib/auth";
import { assertSelfAccess, getActorStoreId } from "@/server/auth/permissions";
import { getResellerBalance } from "@/server/services/balance.service";

export async function getSelfBalance(user: SessionUser) {
  assertSelfAccess(user, user.id);
  const storeId = getActorStoreId(user);
  return getResellerBalance(storeId, user.id);
}
