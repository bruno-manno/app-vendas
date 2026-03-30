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
    where: { storeId },
    take,
    orderBy: { createdAt: "desc" },
    include: RECENT_ORDER_INCLUDE,
  });
}

export async function groupOrderTotalsByReseller(storeId: string) {
  return db.order.groupBy({
    by: ["resellerId"],
    where: { storeId, status: { not: OrderStatus.CANCELLED } },
    _sum: { totalAmount: true },
  });
}

export async function groupPaymentTotalsByReseller(storeId: string) {
  return db.payment.groupBy({
    by: ["resellerId"],
    where: { storeId },
    _sum: { amount: true },
  });
}
