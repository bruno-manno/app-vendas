import { ok } from "@/lib/api";
import { withAdminRoute } from "@/server/http/withRole";
import {
  getAdminResellerBalance,
  parseResellerIdParams,
} from "@/server/controllers/admin/resellers.controller";

export const GET = withAdminRoute(async (_request, context, user) => {
  const { id } = parseResellerIdParams(await context.params);
  const balance = await getAdminResellerBalance(id, user);
  return ok(balance);
});
