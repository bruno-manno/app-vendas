import { ok } from "@/lib/api";
import { withAdminRoute } from "@/lib/api/withRole";
import { getResellerBalance } from "@/server/services/balance.service";

export const GET = withAdminRoute(async (_request, context) => {
  const { id } = await context.params;
  const balance = await getResellerBalance(id);
  return ok(balance);
});
