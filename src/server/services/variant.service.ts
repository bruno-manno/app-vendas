import { logEvent } from "@/lib/logger";
import { db } from "@/server/db/client";

export type StockAdjustmentAction = "increase" | "decrease";

export async function adjustVariantStock(
  variantId: string,
  action: StockAdjustmentAction,
  quantity: number,
) {
  if (quantity <= 0) {
    throw new Error("A quantidade deve ser maior que zero.");
  }

  return db.$transaction(async (tx) => {
    const variant = await tx.productVariant.findUnique({
      where: { id: variantId },
    });

    if (!variant) {
      throw new Error("Variante não encontrada.");
    }

    if (action === "increase") {
      const updated = await tx.productVariant.update({
        where: { id: variantId },
        data: { stockQuantity: { increment: quantity } },
      });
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
        stockQuantity: { gte: quantity },
      },
      data: {
        stockQuantity: { decrement: quantity },
      },
    });

    if (updateResult.count === 0) {
      throw new Error("Estoque insuficiente para este ajuste.");
    }

    const updated = await tx.productVariant.findUniqueOrThrow({
      where: { id: variantId },
    });
    logEvent("stock.updated", {
      variantId,
      action: "decrease",
      quantity,
      newStock: updated.stockQuantity,
    });
    return updated;
  });
}
