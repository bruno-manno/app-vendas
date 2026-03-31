import { OrderStatus } from "@prisma/client";
import { db } from "@/server/db/client";
import type { Prisma } from "@prisma/client";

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
const REVENUE_STATUSES: OrderStatus[] = [
  OrderStatus.PAID,
  OrderStatus.SHIPPED,
  OrderStatus.RECEIVED,
  OrderStatus.ARCHIVED,
];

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
  const paidRangeFilter: Prisma.OrderWhereInput = {
    OR: [
      { paidAt: { gte: from, lte: to } },
      { paidAt: null, createdAt: { gte: from, lte: to } },
    ],
  };
  const rows = await db.order.aggregate({
    where: {
      storeId,
      status: { in: REVENUE_STATUSES },
      ...paidRangeFilter,
    },
    _sum: {
      totalAmount: true,
      stripeFeeAmount: true,
    },
  });
  const gross = Number(rows._sum.totalAmount ?? 0);
  let totalCost = 0;
  try {
    const costRows = await db.orderItem.findMany({
      where: {
        order: {
          storeId,
          status: { in: REVENUE_STATUSES },
          ...paidRangeFilter,
        },
      },
      select: {
        quantity: true,
        variant: {
          select: {
            product: {
              select: { costPrice: true },
            },
          },
        },
      },
    });
    totalCost = costRows.reduce(
      (sum, row) => sum + Number(row.variant.product.costPrice ?? 0) * row.quantity,
      0,
    );
  } catch {
    // Fallback while DB/client is outdated (e.g., migration not applied yet): compute without cost.
    totalCost = 0;
  }
  const resellerFee = gross * 0.1;
  return { grossRevenue: gross, netRevenue: gross - resellerFee - totalCost };
}

export async function rankResellersByPaidOrdersInRange(
  storeId: string,
  from: Date,
  to: Date,
  take: number,
) {
  const paidRangeFilter: Prisma.OrderWhereInput = {
    OR: [
      { paidAt: { gte: from, lte: to } },
      { paidAt: null, createdAt: { gte: from, lte: to } },
    ],
  };
  const grouped = await db.order.groupBy({
    by: ["resellerId"],
    where: {
      storeId,
      status: { in: REVENUE_STATUSES },
      ...paidRangeFilter,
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
