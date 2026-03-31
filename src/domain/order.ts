import { OrderStatus } from "@prisma/client";
import { AppError } from "@/core/errors";

export const MAX_CREATE_ORDER_RETRIES = 3;

export const STOCK_INSUFFICIENT_MSG = "Estoque insuficiente para este produto.";

/** Statuses from which an order may transition to CANCELLED (stock restored). */
export const CANCELLABLE_ORDER_STATUSES: OrderStatus[] = [OrderStatus.PENDING, OrderStatus.PAID];

export function assertOrderNotCancelled(status: OrderStatus) {
  if (status === OrderStatus.CANCELLED) {
    throw new AppError("CONFLICT", "Este pedido já foi cancelado.");
  }
}

export function assertOrderNotArchived(status: OrderStatus) {
  if (status === OrderStatus.ARCHIVED) {
    throw new AppError("CONFLICT", "Este pedido está arquivado.");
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
      throw new AppError("BAD_REQUEST", "Quantidade inválida.");
    }
    map.set(item.variantId, (map.get(item.variantId) ?? 0) + item.quantity);
  }
  return Array.from(map.entries()).map(([variantId, quantity]) => ({
    variantId,
    quantity,
  }));
}
