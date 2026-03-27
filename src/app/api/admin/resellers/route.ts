import { ok } from "@/lib/api";
import { withAdminRoute } from "@/lib/api/withRole";
import { getStoreId } from "@/lib/auth";
import { parsePagination } from "@/server/http/pagination";
import { listResellers } from "@/server/services/user.service";

export const GET = withAdminRoute(async (request, _context, user) => {
  const storeId = getStoreId(user);
  const pagination = parsePagination(request.url);
  const resellers = await listResellers(storeId, {
    skip: pagination.skip,
    take: pagination.limit,
  });
  return ok(resellers);
});
