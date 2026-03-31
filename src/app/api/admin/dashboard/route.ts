import { ok } from "@/lib/api";
import { withAdminRoute } from "@/server/http/withRole";
import { getAdminDashboardForUser } from "@/server/controllers/admin/dashboard.controller";

export const GET = withAdminRoute(async (request, _context, user) => {
  const data = await getAdminDashboardForUser(request, user);
  return ok(data);
});
