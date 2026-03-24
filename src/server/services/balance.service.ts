import { OrderStatus } from "@prisma/client";
import { db } from "@/server/db/client";

export async function getResellerBalance(resellerId: string) {
  const [ordersAgg, paymentsAgg] = await Promise.all([
    db.order.aggregate({
      where: {
        resellerId,
        status: { not: OrderStatus.CANCELLED },
      },
      _sum: { totalAmount: true },
    }),
    db.payment.aggregate({
      where: { resellerId },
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

export async function getResellerPaymentHistory(resellerId: string) {
  return db.payment.findMany({
    where: { resellerId },
    orderBy: { paidAt: "desc" },
    select: {
      id: true,
      amount: true,
      paidAt: true,
      note: true,
    },
  });
}
