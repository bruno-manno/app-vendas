import { Prisma } from "@prisma/client";
import { ok } from "@/lib/api";
import { withResellerRoute } from "@/server/http/withRole";
import { getActorStoreId } from "@/server/auth/permissions";
import { db } from "@/server/db/client";

function startOfCurrentMonth() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
}

export const GET = withResellerRoute(async (_request, _context, user) => {
  const storeId = getActorStoreId(user);
  const monthStart = startOfCurrentMonth();

  const [ordersInMonth, pendingCount, commissionRows] = await Promise.all([
    db.order.count({
      where: { storeId, resellerId: user.id, createdAt: { gte: monthStart } },
    }),
    db.order.count({
      where: { storeId, resellerId: user.id, status: "PENDING" },
    }),
    db.orderItem.findMany({
      where: {
        order: {
          storeId,
          resellerId: user.id,
          createdAt: { gte: monthStart },
        },
      },
      select: {
        quantity: true,
        unitPrice: true,
        variant: { select: { product: { select: { basePrice: true } } } },
      },
    }),
  ]);

  let commission = new Prisma.Decimal(0);
  for (const row of commissionRows) {
    const sale = new Prisma.Decimal(row.unitPrice);
    const base = row.variant.product.basePrice ?? new Prisma.Decimal(0);
    const qty = new Prisma.Decimal(row.quantity);
    commission = commission.add(sale.sub(base).mul(qty));
  }

  return ok({
    ordersInMonth,
    pendingCount,
    commissionInMonth: Number(commission.toDecimalPlaces(2)),
  });
});
