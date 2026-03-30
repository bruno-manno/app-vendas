import { OrderStatus } from "@prisma/client";
import { db } from "@/server/db/client";

export async function aggregateResellerBalanceTotals(storeId: string, resellerId: string) {
  const [ordersAgg, paymentsAgg] = await Promise.all([
    db.order.aggregate({
      where: {
        storeId,
        resellerId,
        status: { not: OrderStatus.CANCELLED },
      },
      _sum: { totalAmount: true },
    }),
    db.payment.aggregate({
      where: { storeId, resellerId },
      _sum: { amount: true },
    }),
  ]);

  return {
    totalOrders: Number(ordersAgg._sum.totalAmount ?? 0),
    totalPayments: Number(paymentsAgg._sum.amount ?? 0),
  };
}
