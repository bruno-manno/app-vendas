import { logEvent } from "@/lib/logger";
import { db } from "@/server/db/client";

export type StockAdjustmentAction = "increase" | "decrease";

export async function adjustVariantStock(
  storeId: string,
  variantId: string,
  action: StockAdjustmentAction,
  quantity: number,
) {
  if (quantity <= 0) {
    throw new Error("A quantidade deve ser maior que zero.");
  }

  return db.$transaction(async (tx) => {
    const variant = await tx.productVariant.findFirst({
      where: { id: variantId, storeId },
    });

    if (!variant) {
      throw new Error("Variante não encontrada.");
    }

    if (action === "increase") {
      const updatedCount = await tx.productVariant.updateMany({
        where: { id: variantId, storeId },
        data: { stockQuantity: { increment: quantity } },
      });
      if (updatedCount.count === 0) {
        throw new Error("Variante não encontrada.");
      }
      const updated = await tx.productVariant.findFirst({
        where: { id: variantId, storeId },
      });
      if (!updated) {
        throw new Error("Variante não encontrada.");
      }
      logEvent("stock.updated", {
        variantId,
        action: "increase",
        quantity,
        newStock: updated.stockQuantity,
      });
      return updated;
    }

    const updateResult = await tx.productVariant.updateMany({
      where: {
        id: variantId,
        storeId,
        stockQuantity: { gte: quantity },
      },
      data: {
        stockQuantity: { decrement: quantity },
      },
    });

    if (updateResult.count === 0) {
      throw new Error("Estoque insuficiente para este ajuste.");
    }

    const updated = await tx.productVariant.findFirst({
      where: { id: variantId, storeId },
    });
    if (!updated) {
      throw new Error("Variante não encontrada.");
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
