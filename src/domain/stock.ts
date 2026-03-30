import { AppError } from "@/core/errors";

/** Validates admin/reseller stock adjustment quantity (strictly positive integer). */
export function assertPositiveStockAdjustmentQuantity(quantity: number) {
  if (!Number.isInteger(quantity) || quantity <= 0) {
    throw new AppError("BAD_REQUEST", "A quantidade deve ser um inteiro maior que zero.");
  }
}
