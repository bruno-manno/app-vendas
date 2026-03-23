import { db } from "@/server/db/client";

export async function getResellerBalance(resellerId: string) {
  const [purchased, paid] = await Promise.all([
    db.order.aggregate({
      where: { resellerId },
      _sum: { totalAmount: true },
    }),
    db.payment.aggregate({
      where: { resellerId },
      _sum: { amount: true },
    }),
  ]);

  const totalPurchased = Number(purchased._sum.totalAmount ?? 0);
  const totalPaid = Number(paid._sum.amount ?? 0);
  const outstandingBalance = totalPurchased - totalPaid;

  return {
    totalPurchased,
    totalPaid,
    outstandingBalance,
  };
}
