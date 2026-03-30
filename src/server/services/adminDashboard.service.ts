import { computeResellerBalance } from "@/domain/balance";
import {
  findRecentOrdersForDashboard,
  groupOrderTotalsByReseller,
  groupPaymentTotalsByReseller,
} from "@/server/repositories/adminDashboard.repository";
import { aggregateTopProducts } from "@/server/repositories/order.repository";
import { findResellersByName } from "@/server/repositories/user.repository";

const RECENT_ORDERS_LIMIT = 8;
const TOP_PRODUCTS_LIMIT = 5;
const DUE_RESELLERS_LIMIT = 10;

export async function getAdminDashboardSnapshot(storeId: string) {
  const [recentOrders, resellers, orderAgg, paymentAgg] = await Promise.all([
    findRecentOrdersForDashboard(storeId, RECENT_ORDERS_LIMIT),
    findResellersByName(storeId),
    groupOrderTotalsByReseller(storeId),
    groupPaymentTotalsByReseller(storeId),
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
      ...computeResellerBalance(totalOrders, totalPayments),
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
