import { OrderStatus } from "@prisma/client";
import { db } from "@/server/db/client";

export async function getResellerBalance(storeId: string, resellerId: string) {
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

  const totalOrders = Number(ordersAgg._sum.totalAmount ?? 0);
  const totalPayments = Number(paymentsAgg._sum.amount ?? 0);
  const currentBalance = totalOrders - totalPayments;

  return {
    totalOrders,
    totalPayments,
    currentBalance,
  };
}

export async function getResellerPaymentHistory(storeId: string, resellerId: string) {
  return db.payment.findMany({
    where: { storeId, resellerId },
    orderBy: { paidAt: "desc" },
    select: {
      id: true,
      amount: true,
      paidAt: true,
      note: true,
    },
  });
}
