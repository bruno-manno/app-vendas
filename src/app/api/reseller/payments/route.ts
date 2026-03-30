import { ok } from "@/lib/api";
import { withResellerRoute } from "@/lib/api/withRole";
import { listSelfPayments } from "@/server/controllers/reseller/payments.controller";

export const GET = withResellerRoute(async (request, _context, user) => {
  const payments = await listSelfPayments(request, user);
  return ok(payments);
});
