import { ok } from "@/lib/api";
import { withAdminRoute } from "@/server/http/withRole";
import { listAdminResellers } from "@/server/controllers/admin/resellers.controller";

export const GET = withAdminRoute(async (request, _context, user) => {
  const resellers = await listAdminResellers(request, user);
  return ok(resellers);
});
