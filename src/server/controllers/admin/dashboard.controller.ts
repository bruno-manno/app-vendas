import type { SessionUser } from "@/lib/auth";
import { getActorStoreId } from "@/server/auth/permissions";
import {
  getAdminDashboardSnapshot,
  parseDashboardPeriod,
} from "@/server/services/adminDashboard.service";

export async function getAdminDashboardForUser(request: Request, user: SessionUser) {
  const storeId = getActorStoreId(user);
  const period = parseDashboardPeriod(new URL(request.url).searchParams);
  return getAdminDashboardSnapshot(storeId, period);
}
