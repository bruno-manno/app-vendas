import type { SessionUser } from "@/lib/auth";
import { getStoreId } from "@/lib/auth";
import { getAdminDashboardSnapshot } from "@/server/services/adminDashboard.service";

export async function getAdminDashboardForUser(user: SessionUser) {
  const storeId = getStoreId(user);
  return getAdminDashboardSnapshot(storeId);
}
