import {
  aggregateRevenueForPeriod,
  findRecentOrdersForDashboard,
  rankResellersByPaidOrdersInRange,
} from "@/server/repositories/adminDashboard.repository";
import { aggregateTopProducts } from "@/server/repositories/order.repository";

const RECENT_ORDERS_LIMIT = 8;
const TOP_PRODUCTS_LIMIT = 10;
const RESELLER_RANK_LIMIT = 10;

export type DashboardPeriod = {
  from: Date;
  to: Date;
};

export async function getAdminDashboardSnapshot(storeId: string, period: DashboardPeriod) {
  const [recentOrders, revenue, topProducts, resellerRankingMonth] = await Promise.all([
    findRecentOrdersForDashboard(storeId, RECENT_ORDERS_LIMIT),
    aggregateRevenueForPeriod(storeId, period.from, period.to),
    aggregateTopProducts(storeId, TOP_PRODUCTS_LIMIT, period),
    rankResellersCurrentMonth(storeId),
  ]);

  return {
    recentOrders,
    grossRevenue: revenue.grossRevenue,
    netRevenue: revenue.netRevenue,
    topProducts,
    resellerRankingMonth,
  };
}

function startOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), 1, 0, 0, 0, 0);
}

function endOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);
}

async function rankResellersCurrentMonth(storeId: string) {
  const now = new Date();
  const from = startOfMonth(now);
  const to = endOfMonth(now);
  return rankResellersByPaidOrdersInRange(storeId, from, to, RESELLER_RANK_LIMIT);
}

export function parseDashboardPeriod(searchParams: URLSearchParams): DashboardPeriod {
  const now = new Date();
  const customFrom = searchParams.get("from");
  const customTo = searchParams.get("to");
  if (customFrom && customTo) {
    const from = new Date(customFrom);
    const to = new Date(customTo);
    if (!Number.isNaN(from.getTime()) && !Number.isNaN(to.getTime())) {
      return { from, to };
    }
  }

  const preset = searchParams.get("period") ?? "month";
  const end = new Date(now);

  if (preset === "today") {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    return { from: start, to: end };
  }

  if (preset === "week") {
    const start = new Date(now);
    start.setDate(now.getDate() - 7);
    start.setHours(0, 0, 0, 0);
    return { from: start, to: end };
  }

  if (preset === "month") {
    return {
      from: startOfMonth(now),
      to: end,
    };
  }

  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  return { from: start, to: end };
}
