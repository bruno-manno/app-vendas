import { OrderStatus } from "@prisma/client";

export const MAX_CREATE_ORDER_RETRIES = 3;

export const STOCK_INSUFFICIENT_MSG = "Estoque insuficiente para este produto.";

/** Statuses from which an order may transition to CANCELLED (stock restored). */
export const CANCELLABLE_ORDER_STATUSES: OrderStatus[] = [OrderStatus.PENDING, OrderStatus.PREPARING];

export function assertOrderNotCancelled(status: OrderStatus) {
  if (status === OrderStatus.CANCELLED) {
    throw new Error("Este pedido já foi cancelado.");
  }
}

export type CheckoutLineInput = {
  variantId: string;
  quantity: number;
};

export type CheckoutLine = {
  variantId: string;
  quantity: number;
};

/** Merge duplicate variant lines in the cart (same variantId). */
export function aggregateCheckoutLines(items: CheckoutLineInput[]): CheckoutLine[] {
  const map = new Map<string, number>();
  for (const item of items) {
    if (item.quantity <= 0) {
      throw new Error("Quantidade inválida.");
    }
    map.set(item.variantId, (map.get(item.variantId) ?? 0) + item.quantity);
  }
  return Array.from(map.entries()).map(([variantId, quantity]) => ({
    variantId,
    quantity,
  }));
}
