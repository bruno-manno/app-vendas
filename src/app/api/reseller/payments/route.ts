import { ok } from "@/lib/api";
import { withResellerRoute } from "@/lib/api/withRole";
import { getStoreId } from "@/lib/auth";
import { getResellerPaymentHistory } from "@/server/services/balance.service";

export const GET = withResellerRoute(async (_request, _context, user) => {
  const storeId = getStoreId(user);
  const payments = await getResellerPaymentHistory(storeId, user.id);
  return ok(payments);
});
