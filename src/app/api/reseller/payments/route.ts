import { ok } from "@/lib/api";
import { withResellerRoute } from "@/lib/api/withRole";
import { getResellerPaymentHistory } from "@/server/services/balance.service";

export const GET = withResellerRoute(async (_request, _context, user) => {
  const payments = await getResellerPaymentHistory(user.id);
  return ok(payments);
});
