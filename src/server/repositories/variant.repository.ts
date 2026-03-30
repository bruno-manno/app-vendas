import type { Prisma } from "@prisma/client";

export function findVariantInStore(
  tx: Prisma.TransactionClient,
  storeId: string,
  variantId: string,
) {
  return tx.productVariant.findFirst({
    where: { id: variantId, storeId },
  });
}

export function decrementVariantStockIfSufficient(
  tx: Prisma.TransactionClient,
  storeId: string,
  variantId: string,
  quantity: number,
) {
  return tx.productVariant.updateMany({
    where: {
      id: variantId,
      storeId,
      stockQuantity: { gte: quantity },
    },
    data: {
      stockQuantity: { decrement: quantity },
    },
  });
}

export function incrementVariantStock(
  tx: Prisma.TransactionClient,
  storeId: string,
  variantId: string,
  quantity: number,
) {
  return tx.productVariant.updateMany({
    where: { id: variantId, storeId },
    data: { stockQuantity: { increment: quantity } },
  });
}
