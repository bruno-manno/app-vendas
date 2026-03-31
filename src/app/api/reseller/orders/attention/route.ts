import { ok } from "@/lib/api";
import { OrderStatus } from "@prisma/client";
import { assertSelfAccess, getActorStoreId } from "@/server/auth/permissions";
import { db } from "@/server/db/client";
import { withResellerRoute } from "@/server/http/withRole";

export const GET = withResellerRoute(async (_request, _context, user) => {
  assertSelfAccess(user, user.id);
  const storeId = getActorStoreId(user);
  const count = await db.order.count({
    where: {
      storeId,
      resellerId: user.id,
      status: OrderStatus.SHIPPED,
    },
  });
  return ok({ count });
});
