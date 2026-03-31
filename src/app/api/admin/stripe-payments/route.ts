import { ok } from "@/lib/api";
import { withAdminRoute } from "@/server/http/withRole";
import { listAdminStripePayments } from "@/server/controllers/admin/stripePayments.controller";

export const GET = withAdminRoute(async (request, _context, user) => {
  const data = await listAdminStripePayments(request, user);
  return ok(data);
});
