/** Validates admin/reseller stock adjustment quantity (strictly positive integer). */
export function assertPositiveStockAdjustmentQuantity(quantity: number) {
  if (!Number.isInteger(quantity) || quantity <= 0) {
    throw new Error("A quantidade deve ser um inteiro maior que zero.");
  }
}
