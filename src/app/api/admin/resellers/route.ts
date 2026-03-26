import { ok } from "@/lib/api";
import { withAdminRoute } from "@/lib/api/withRole";
import { listResellers } from "@/server/services/user.service";

export const GET = withAdminRoute(async () => {
  const resellers = await listResellers();
  return ok(resellers);
});
