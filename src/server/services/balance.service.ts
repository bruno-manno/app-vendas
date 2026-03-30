import { computeResellerBalance } from "@/domain/balance";
import { aggregateResellerBalanceTotals } from "@/server/repositories/balance.repository";
import { findResellerPayments } from "@/server/repositories/payment.repository";

export async function getResellerBalance(storeId: string, resellerId: string) {
  const totals = await aggregateResellerBalanceTotals(storeId, resellerId);
  return computeResellerBalance(totals.totalOrders, totals.totalPayments);
}

export async function getResellerPaymentHistory(
  storeId: string,
  resellerId: string,
  pagination: { skip: number; take: number },
) {
  return findResellerPayments(storeId, resellerId, pagination);
}
