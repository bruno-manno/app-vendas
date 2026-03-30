import { ok } from "@/lib/api";
import { withResellerRoute } from "@/server/http/withRole";
import { getSelfBalance } from "@/server/controllers/reseller/balance.controller";

export const GET = withResellerRoute(async (_request, _context, user) => {
  const balance = await getSelfBalance(user);
  return ok(balance);
});
