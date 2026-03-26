import { ok } from "@/lib/api";
import { withAdminRoute } from "@/lib/api/withRole";
import { getStoreId } from "@/lib/auth";
import { getAdminDashboardSnapshot } from "@/server/services/adminDashboard.service";

export const GET = withAdminRoute(async (_request, _context, user) => {
  const storeId = getStoreId(user);
  const data = await getAdminDashboardSnapshot(storeId);
  return ok(data);
});
