/**
 * Pure balance calculations for reseller debt (orders minus payments).
 */
export function computeResellerBalance(totalOrders: number, totalPayments: number) {
  return {
    totalOrders,
    totalPayments,
    currentBalance: totalOrders - totalPayments,
  };
}
