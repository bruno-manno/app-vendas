import type { SessionUser } from "@/lib/auth";
import { getActorStoreId } from "@/server/auth/permissions";
import { getAdminDashboardSnapshot } from "@/server/services/adminDashboard.service";

export async function getAdminDashboardForUser(user: SessionUser) {
  const storeId = getActorStoreId(user);
  return getAdminDashboardSnapshot(storeId);
}
