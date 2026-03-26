import { ok } from "@/lib/api";
import { withAdminRoute } from "@/lib/api/withRole";
import { getAdminDashboardSnapshot } from "@/server/services/adminDashboard.service";

export const GET = withAdminRoute(async () => {
  const data = await getAdminDashboardSnapshot();
  return ok(data);
});
