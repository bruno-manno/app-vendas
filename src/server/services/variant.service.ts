import { assertPositiveStockAdjustmentQuantity } from "@/domain/stock";
import { AppError } from "@/core/errors";
import { logEvent } from "@/lib/logger";
import { db } from "@/server/db/client";
import {
  decrementVariantStockIfSufficient,
  findVariantInStore,
  incrementVariantStock,
} from "@/server/repositories/variant.repository";

export type StockAdjustmentAction = "increase" | "decrease";

export async function adjustVariantStock(
  storeId: string,
  variantId: string,
  action: StockAdjustmentAction,
  quantity: number,
) {
  assertPositiveStockAdjustmentQuantity(quantity);

  return db.$transaction(async (tx) => {
    const variant = await findVariantInStore(tx, storeId, variantId);

    if (!variant) {
      throw new AppError("NOT_FOUND", "Variante não encontrada.");
    }

    if (action === "increase") {
      const updatedCount = await incrementVariantStock(tx, storeId, variantId, quantity);
      if (updatedCount.count === 0) {
        throw new AppError("NOT_FOUND", "Variante não encontrada.");
      }
      const updated = await findVariantInStore(tx, storeId, variantId);
      if (!updated) {
        throw new AppError("NOT_FOUND", "Variante não encontrada.");
      }
      logEvent("stock.updated", {
        variantId,
        action: "increase",
        quantity,
        newStock: updated.stockQuantity,
      });
      return updated;
    }

    const updateResult = await decrementVariantStockIfSufficient(tx, storeId, variantId, quantity);

    if (updateResult.count === 0) {
      throw new AppError("CONFLICT", "Estoque insuficiente para este ajuste.");
    }

    const updated = await findVariantInStore(tx, storeId, variantId);
    if (!updated) {
      throw new AppError("NOT_FOUND", "Variante não encontrada.");
    }
    logEvent("stock.updated", {
      variantId,
      action: "decrease",
      quantity,
      newStock: updated.stockQuantity,
    });
    return updated;
  });
}
