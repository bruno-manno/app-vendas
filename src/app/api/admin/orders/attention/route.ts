import { ok } from "@/lib/api";
import { OrderStatus } from "@prisma/client";
import { db } from "@/server/db/client";
import { getActorStoreId } from "@/server/auth/permissions";
import { withAdminRoute } from "@/server/http/withRole";

export const GET = withAdminRoute(async (_request, _context, user) => {
  const storeId = getActorStoreId(user);
  const count = await db.order.count({
    where: {
      storeId,
      status: OrderStatus.PAID,
    },
  });
  return ok({ count });
});
