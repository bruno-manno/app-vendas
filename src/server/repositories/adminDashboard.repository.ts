import { OrderStatus } from "@prisma/client";
import { db } from "@/server/db/client";

const RECENT_ORDER_INCLUDE = {
  reseller: {
    select: { id: true, name: true, email: true },
  },
  items: {
    include: {
      variant: {
        include: { product: true },
      },
    },
  },
} as const;

export async function findRecentOrdersForDashboard(storeId: string, take: number) {
  return db.order.findMany({
    where: { storeId, status: { not: OrderStatus.ARCHIVED } },
    take,
    orderBy: { createdAt: "desc" },
    include: RECENT_ORDER_INCLUDE,
  });
}

export async function aggregateRevenueForPeriod(
  storeId: string,
  from: Date,
  to: Date,
) {
  const rows = await db.order.aggregate({
    where: {
      storeId,
      status: OrderStatus.PAID,
      paidAt: { gte: from, lte: to },
    },
    _sum: {
      totalAmount: true,
      stripeFeeAmount: true,
    },
  });
  const gross = Number(rows._sum.totalAmount ?? 0);
  const fees = Number(rows._sum.stripeFeeAmount ?? 0);
  return { grossRevenue: gross, netRevenue: gross - fees };
}

export async function rankResellersByPaidOrdersInRange(
  storeId: string,
  from: Date,
  to: Date,
  take: number,
) {
  const grouped = await db.order.groupBy({
    by: ["resellerId"],
    where: {
      storeId,
      status: OrderStatus.PAID,
      paidAt: { gte: from, lte: to },
    },
    _sum: { totalAmount: true },
    orderBy: { _sum: { totalAmount: "desc" } },
    take,
  });

  const ids = grouped.map((g) => g.resellerId);
  const users = ids.length
    ? await db.user.findMany({
        where: { id: { in: ids } },
        select: { id: true, name: true },
      })
    : [];
  const byId = new Map(users.map((u) => [u.id, u.name]));

  return grouped.map((row, index) => ({
    rank: index + 1,
    resellerId: row.resellerId,
    name: byId.get(row.resellerId) ?? "—",
    totalSales: Number(row._sum.totalAmount ?? 0),
  }));
}
