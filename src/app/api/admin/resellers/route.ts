import { ok } from "@/lib/api";
import { withAdminRoute } from "@/lib/api/withRole";
import { getStoreId } from "@/lib/auth";
import { listResellers } from "@/server/services/user.service";

export const GET = withAdminRoute(async (_request, _context, user) => {
  const storeId = getStoreId(user);
  const resellers = await listResellers(storeId);
  return ok(resellers);
});
