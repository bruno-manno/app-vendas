/**
 * Checkout: SERIALIZABLE transactions + bounded retries on P2034 (serialization failure).
 * Paid orders are created after Stripe Checkout (webhook) or via `createPaidOrderAfterStripeCheckout`.
 */
import { OrderStatus, Prisma } from "@prisma/client";
import { AppError } from "@/core/errors";
import { logEvent } from "@/lib/logger";
import {
  aggregateCheckoutLines,
  CANCELLABLE_ORDER_STATUSES,
  MAX_CREATE_ORDER_RETRIES,
  STOCK_INSUFFICIENT_MSG,
} from "@/domain/order";
import { db } from "@/server/db/client";
import {
  createPaidOrderWithItems,
  findAdminOrders,
  findOrderByIdempotencyKey,
  findOrderByIdForStore,
  findOrderWithAdminInclude,
  findOrderWithItemsByStore,
  findResellerOrders,
  updateOrderStatusMany,
} from "@/server/repositories/order.repository";
import type { AdminOrderListFilters } from "@/server/repositories/order.repository";
import {
  decrementVariantStockIfSufficient,
  findVariantInStore,
  incrementVariantStock,
} from "@/server/repositories/variant.repository";

export type { AdminOrderListFilters };

type CheckoutItem = {
  variantId: string;
  quantity: number;
};

export type CreateOrderOptions = {
  idempotencyKey?: string;
};

type StripeOrderMeta = {
  sessionId: string;
  paymentIntentId: string | null;
  feeAmount: number | null;
  paidAt: Date;
  referralSlug?: string;
  orderSource?: string;
};

export async function createPaidOrderAfterStripeCheckout(
  storeId: string,
  resellerId: string,
  items: CheckoutItem[],
  stripe: StripeOrderMeta,
  options?: CreateOrderOptions,
) {
  if (!items.length) {
    throw new AppError("BAD_REQUEST", "O carrinho está vazio.");
  }

  const idempotencyKey = options?.idempotencyKey ?? stripe.sessionId;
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
            const order = await createPaidOrderWithItems(tx, {
              resellerId,
              storeId,
              totalAmount,
              idempotencyKey,
              resolvedItems,
              stripeCheckoutSessionId: stripe.sessionId,
              stripePaymentIntentId: stripe.paymentIntentId,
              stripeFeeAmount: stripe.feeAmount,
              paidAt: stripe.paidAt,
              referralSlug: stripe.referralSlug,
              orderSource: stripe.orderSource,
            });

            logEvent("order.created", {
              orderId: order.id,
              resellerId,
              itemCount: resolvedItems.length,
              totalAmount,
              source: "stripe",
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

export async function setOrderStatus(
  storeId: string,
  orderId: string,
  newStatus: OrderStatus,
  cancelReason?: string,
  options?: { forceTransition?: boolean },
) {
  return db.$transaction(async (tx) => {
    const order = await findOrderWithItemsByStore(tx, storeId, orderId);

    if (!order) {
      throw new AppError("NOT_FOUND", "Pedido não encontrado.");
    }

    if (options?.forceTransition) {
      const updatedCount = await updateOrderStatusMany(
        tx,
        storeId,
        orderId,
        newStatus,
        newStatus === OrderStatus.CANCELLED ? cancelReason ?? "AJUSTE MANUAL (TESTE)" : null,
      );
      if (updatedCount.count === 0) {
        throw new AppError("NOT_FOUND", "Pedido não encontrado.");
      }
      const updated = await findOrderWithAdminInclude(tx, storeId, orderId);
      if (!updated) {
        throw new AppError("NOT_FOUND", "Pedido não encontrado.");
      }
      return updated;
    }

    if (order.status === OrderStatus.ARCHIVED) {
      throw new AppError("CONFLICT", "Pedidos arquivados não podem ser alterados.");
    }

    if (
      newStatus !== OrderStatus.CANCELLED &&
      newStatus !== OrderStatus.ARCHIVED &&
      newStatus !== OrderStatus.SHIPPED &&
      newStatus !== OrderStatus.RECEIVED &&
      newStatus !== OrderStatus.PAID
    ) {
      throw new AppError("BAD_REQUEST", "Atualização de status inválida.");
    }

    if (newStatus === OrderStatus.PAID) {
      if (order.status !== OrderStatus.CANCELLED) {
        throw new AppError("CONFLICT", "Somente pedidos cancelados podem ser descancelados.");
      }

      for (const item of order.items) {
        const updateResult = await decrementVariantStockIfSufficient(
          tx,
          storeId,
          item.variantId,
          item.quantity,
        );
        if (updateResult.count === 0) {
          throw new AppError(
            "CONFLICT",
            "Sem estoque para descancelar este pedido. Reponha o estoque e tente novamente.",
          );
        }
      }

      const updatedCount = await updateOrderStatusMany(
        tx,
        storeId,
        orderId,
        OrderStatus.PAID,
        null,
      );
      if (updatedCount.count === 0) {
        throw new AppError("NOT_FOUND", "Pedido não encontrado.");
      }

      const updated = await findOrderWithAdminInclude(tx, storeId, orderId);
      if (!updated) {
        throw new AppError("NOT_FOUND", "Pedido não encontrado.");
      }

      return updated;
    }

    if (order.status === OrderStatus.CANCELLED) {
      throw new AppError("CONFLICT", "Pedido cancelado só pode ser descancelado.");
    }

    if (newStatus === OrderStatus.CANCELLED) {
      if (!CANCELLABLE_ORDER_STATUSES.includes(order.status)) {
        throw new AppError(
          "CONFLICT",
          "Apenas pedidos pagos podem ser cancelados.",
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

      const updatedCount = await updateOrderStatusMany(
        tx,
        storeId,
        orderId,
        OrderStatus.CANCELLED,
        cancelReason,
      );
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

    if (newStatus === OrderStatus.ARCHIVED) {
      const updatedCount = await updateOrderStatusMany(tx, storeId, orderId, OrderStatus.ARCHIVED);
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
        to: OrderStatus.ARCHIVED,
      });

      return updated;
    }

    if (newStatus === OrderStatus.SHIPPED) {
      if (order.status !== OrderStatus.PAID) {
        throw new AppError("CONFLICT", "Apenas pedidos pagos podem ser marcados como enviados.");
      }
      const updatedCount = await updateOrderStatusMany(tx, storeId, orderId, OrderStatus.SHIPPED);
      if (updatedCount.count === 0) {
        throw new AppError("NOT_FOUND", "Pedido não encontrado.");
      }
      const updated = await findOrderWithAdminInclude(tx, storeId, orderId);
      if (!updated) throw new AppError("NOT_FOUND", "Pedido não encontrado.");
      return updated;
    }

    if (newStatus === OrderStatus.RECEIVED) {
      if (order.status !== OrderStatus.SHIPPED) {
        throw new AppError("CONFLICT", "Apenas pedidos enviados podem ser marcados como recebidos.");
      }
      const updatedCount = await updateOrderStatusMany(tx, storeId, orderId, OrderStatus.RECEIVED);
      if (updatedCount.count === 0) {
        throw new AppError("NOT_FOUND", "Pedido não encontrado.");
      }
      const updated = await findOrderWithAdminInclude(tx, storeId, orderId);
      if (!updated) throw new AppError("NOT_FOUND", "Pedido não encontrado.");
      return updated;
    }

    throw new AppError("BAD_REQUEST", "Atualização de status inválida.");
  });
}

export async function getResellerOrders(
  storeId: string,
  resellerId: string,
  pagination: { skip: number; take: number },
) {
  return findResellerOrders(storeId, resellerId, pagination);
}

export async function getAdminOrders(
  storeId: string,
  pagination: { skip: number; take: number },
  filters?: AdminOrderListFilters,
) {
  return findAdminOrders(storeId, pagination, filters);
}

export async function getAdminOrderById(storeId: string, orderId: string) {
  return findOrderByIdForStore(storeId, orderId);
}
