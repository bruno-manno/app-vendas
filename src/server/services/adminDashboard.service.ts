import { OrderStatus } from "@prisma/client";
import { db } from "@/server/db/client";
import { aggregateTopProducts } from "@/server/repositories/order.repository";
import { findResellersByName } from "@/server/repositories/user.repository";

const RECENT_ORDERS_LIMIT = 8;
const TOP_PRODUCTS_LIMIT = 5;
const DUE_RESELLERS_LIMIT = 10;

export async function getAdminDashboardSnapshot(storeId: string) {
  const [recentOrders, resellers] = await Promise.all([
    db.order.findMany({
      where: { storeId },
      take: RECENT_ORDERS_LIMIT,
      orderBy: { createdAt: "desc" },
      include: {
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
      },
    }),
    findResellersByName(storeId),
  ]);

  const [orderAgg, paymentAgg] = await Promise.all([
    db.order.groupBy({
      by: ["resellerId"],
      where: { storeId, status: { not: OrderStatus.CANCELLED } },
      _sum: { totalAmount: true },
    }),
    db.payment.groupBy({
      by: ["resellerId"],
      where: { storeId },
      _sum: { amount: true },
    }),
  ]);

  const orderByReseller = new Map(orderAgg.map((row) => [row.resellerId, Number(row._sum.totalAmount ?? 0)]));
  const paymentsByReseller = new Map(paymentAgg.map((row) => [row.resellerId, Number(row._sum.amount ?? 0)]));

  const balances = resellers.map((r) => {
    const totalOrders = orderByReseller.get(r.id) ?? 0;
    const totalPayments = paymentsByReseller.get(r.id) ?? 0;
    return {
      id: r.id,
      name: r.name,
      email: r.email,
      totalOrders,
      totalPayments,
      currentBalance: totalOrders - totalPayments,
    };
  });

  const resellersWithDueBalance = balances
    .filter((row) => row.currentBalance > 0)
    .sort((a, b) => b.currentBalance - a.currentBalance)
    .slice(0, DUE_RESELLERS_LIMIT);

  const topProducts = await aggregateTopProducts(storeId, TOP_PRODUCTS_LIMIT);

  return {
    recentOrders,
    resellersWithDueBalance,
    topProducts,
  };
}
