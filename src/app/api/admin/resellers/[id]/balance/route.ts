import { ok } from "@/lib/api";
import { withAdminRoute } from "@/lib/api/withRole";
import { getStoreId } from "@/lib/auth";
import { getResellerBalance } from "@/server/services/balance.service";

export const GET = withAdminRoute(async (_request, context, user) => {
  const { id } = await context.params;
  const storeId = getStoreId(user);
  const balance = await getResellerBalance(storeId, id);
  return ok(balance);
});
