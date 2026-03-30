/**
 * Checkout: SERIALIZABLE transactions + bounded retries on P2034 (serialization failure).
 * Optional `idempotencyKey`: unique per store+reseller; concurrent duplicates reconcile via P2002.
 */
import { OrderStatus, Prisma } from "@prisma/client";
import { AppError } from "@/core/errors";
import { logEvent } from "@/lib/logger";
import {
  aggregateCheckoutLines,
  assertOrderNotCancelled,
  CANCELLABLE_ORDER_STATUSES,
  MAX_CREATE_ORDER_RETRIES,
  STOCK_INSUFFICIENT_MSG,
} from "@/domain/order";
import { db } from "@/server/db/client";
import {
  createPendingOrderWithItems,
  findAdminOrders,
  findOrderByIdempotencyKey,
  findOrderWithAdminInclude,
  findOrderWithItemsByStore,
  findResellerOrders,
  updateOrderStatusMany,
} from "@/server/repositories/order.repository";
import {
  decrementVariantStockIfSufficient,
  findVariantInStore,
  incrementVariantStock,
} from "@/server/repositories/variant.repository";

type CheckoutItem = {
  variantId: string;
  quantity: number;
};

export type CreateOrderOptions = {
  idempotencyKey?: string;
};

export async function createOrderForReseller(
  storeId: string,
  resellerId: string,
  items: CheckoutItem[],
  options?: CreateOrderOptions,
) {
  if (!items.length) {
    throw new AppError("BAD_REQUEST", "O carrinho está vazio.");
  }

  const idempotencyKey = options?.idempotencyKey;
  if (idempotencyKey) {
    const existing = await findOrderByIdempotencyKey(storeId, resellerId, idempotencyKey);
    if (existing) {
      return existing;
    }
  }

  const aggregated = aggregateCheckoutLines(items).sort((a, b) =>
    a.variantId.localeCompare(b.variantId),
  );

  for (let attempt = 1; attempt <= MAX_CREATE_ORDER_RETRIES; attempt += 1) {
    try {
      return await db.$transaction(
        async (tx) => {
          const resolvedItems: Array<{
            variantId: string;
            quantity: number;
            unitPrice: number;
            lineTotal: number;
          }> = [];
          let totalAmount = 0;

          for (const item of aggregated) {
            const variant = await findVariantInStore(tx, storeId, item.variantId);
            if (!variant) {
              throw new AppError("NOT_FOUND", "Variante não encontrada.");
            }

            if (variant.stockQuantity < item.quantity) {
              throw new AppError("CONFLICT", STOCK_INSUFFICIENT_MSG);
            }

            const updateResult = await decrementVariantStockIfSufficient(
              tx,
              storeId,
              item.variantId,
              item.quantity,
            );

            if (updateResult.count === 0) {
              throw new AppError("CONFLICT", STOCK_INSUFFICIENT_MSG);
            }

            const unitPrice = Number(variant.resellerPrice);
            const lineTotal = unitPrice * item.quantity;
            totalAmount += lineTotal;

            resolvedItems.push({
              variantId: variant.id,
              quantity: item.quantity,
              unitPrice,
              lineTotal,
            });
          }

          try {
            const order = await createPendingOrderWithItems(tx, {
              resellerId,
              storeId,
              totalAmount,
              resolvedItems,
              idempotencyKey,
            });

            logEvent("order.created", {
              orderId: order.id,
              resellerId,
              itemCount: resolvedItems.length,
              totalAmount,
            });

            return order;
          } catch (err) {
            if (
              idempotencyKey &&
              err instanceof Prisma.PrismaClientKnownRequestError &&
              err.code === "P2002"
            ) {
              const replay = await findOrderByIdempotencyKey(storeId, resellerId, idempotencyKey);
              if (replay) {
                return replay;
              }
            }
            throw err;
          }
        },
        {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        },
      );
    } catch (error) {
      if (
        idempotencyKey &&
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        const replay = await findOrderByIdempotencyKey(storeId, resellerId, idempotencyKey);
        if (replay) {
          return replay;
        }
      }
      if (attempt === MAX_CREATE_ORDER_RETRIES || !isRetryableSerializableError(error)) {
        throw error;
      }
    }
  }

  throw new AppError("CONFLICT", "Não foi possível finalizar o pedido. Tente novamente.");
}

function isRetryableSerializableError(error: unknown) {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2034"
  );
}

export async function setOrderStatus(storeId: string, orderId: string, newStatus: OrderStatus) {
  return db.$transaction(async (tx) => {
    const order = await findOrderWithItemsByStore(tx, storeId, orderId);

    if (!order) {
      throw new AppError("NOT_FOUND", "Pedido não encontrado.");
    }

    assertOrderNotCancelled(order.status);

    if (newStatus === OrderStatus.CANCELLED) {
      if (!CANCELLABLE_ORDER_STATUSES.includes(order.status)) {
        throw new AppError(
          "CONFLICT",
          "Apenas pedidos pendentes ou em preparação podem ser cancelados.",
        );
      }

      for (const item of order.items) {
        await incrementVariantStock(tx, storeId, item.variantId, item.quantity);
        logEvent("stock.updated", {
          reason: "order_cancelled",
          orderId,
          variantId: item.variantId,
          delta: item.quantity,
        });
      }

      const updatedCount = await updateOrderStatusMany(tx, storeId, orderId, OrderStatus.CANCELLED);
      if (updatedCount.count === 0) {
        throw new AppError("NOT_FOUND", "Pedido não encontrado.");
      }

      const updated = await findOrderWithAdminInclude(tx, storeId, orderId);
      if (!updated) {
        throw new AppError("NOT_FOUND", "Pedido não encontrado.");
      }

      logEvent("order.status_changed", {
        orderId,
        resellerId: order.resellerId,
        from: order.status,
        to: OrderStatus.CANCELLED,
      });

      return updated;
    }

    const updatedCount = await updateOrderStatusMany(tx, storeId, orderId, newStatus);
    if (updatedCount.count === 0) {
      throw new AppError("NOT_FOUND", "Pedido não encontrado.");
    }

    const updated = await findOrderWithAdminInclude(tx, storeId, orderId);
    if (!updated) {
      throw new AppError("NOT_FOUND", "Pedido não encontrado.");
    }

    logEvent("order.status_changed", {
      orderId,
      resellerId: order.resellerId,
      from: order.status,
      to: newStatus,
    });

    return updated;
  });
}

export async function getResellerOrders(
  storeId: string,
  resellerId: string,
  pagination: { skip: number; take: number },
) {
  return findResellerOrders(storeId, resellerId, pagination);
}

export async function getAdminOrders(storeId: string, pagination: { skip: number; take: number }) {
  return findAdminOrders(storeId, pagination);
}
