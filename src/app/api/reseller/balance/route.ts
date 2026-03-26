import { ok } from "@/lib/api";
import { withResellerRoute } from "@/lib/api/withRole";
import { getResellerBalance } from "@/server/services/balance.service";

export const GET = withResellerRoute(async (_request, _context, user) => {
  const balance = await getResellerBalance(user.id);
  return ok(balance);
});
