import { OrderStatus } from "@prisma/client";
import { db } from "@/server/db/client";
import { findResellerPayments } from "@/server/repositories/payment.repository";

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

export async function getResellerPaymentHistory(
  storeId: string,
  resellerId: string,
  pagination: { skip: number; take: number },
) {
  return findResellerPayments(storeId, resellerId, pagination);
}
