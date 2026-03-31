import type { SessionUser } from "@/lib/auth";
import { getActorStoreId } from "@/server/auth/permissions";
import { parsePagination } from "@/server/http/pagination";
import { findStripePaymentsForAdmin } from "@/server/repositories/order.repository";

export async function listAdminStripePayments(request: Request, user: SessionUser) {
  const storeId = getActorStoreId(user);
  const pagination = parsePagination(request.url);
  const url = new URL(request.url);
  const from = url.searchParams.get("from");
  const to = url.searchParams.get("to");
  const resellerId = url.searchParams.get("resellerId") ?? undefined;

  const filters = {
    from: from ? new Date(from) : undefined,
    to: to ? new Date(to) : undefined,
    resellerId,
  };

  return findStripePaymentsForAdmin(storeId, filters, {
    skip: pagination.skip,
    take: pagination.limit,
  });
}
