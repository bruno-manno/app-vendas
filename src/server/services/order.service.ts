import { Prisma, OrderStatus } from "@prisma/client";
import { logEvent } from "@/lib/logger";
import { db } from "@/server/db/client";

const CANCELLABLE_STATUSES: OrderStatus[] = [OrderStatus.PENDING, OrderStatus.PREPARING];

const STOCK_INSUFFICIENT_MSG = "Estoque insuficiente para este produto.";
const MAX_CREATE_ORDER_RETRIES = 3;

type CheckoutItem = {
  variantId: string;
  quantity: number;
};

const ORDER_WITH_ITEMS_INCLUDE = {
  items: {
    include: {
      variant: {
        include: {
          product: true,
        },
      },
    },
  },
} as const;

const ADMIN_ORDER_INCLUDE = {
  ...ORDER_WITH_ITEMS_INCLUDE,
  reseller: {
    select: { id: true, name: true, email: true },
  },
} as const;

/** Merge duplicate variant lines in the cart (same variantId). */
function aggregateQuantities(items: CheckoutItem[]): CheckoutItem[] {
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

export async function createOrderForReseller(
  storeId: string,
  resellerId: string,
  items: CheckoutItem[],
) {
  if (!items.length) {
    throw new Error("O carrinho está vazio.");
  }

  // Process variants in stable order to reduce write conflicts across concurrent checkouts.
  const aggregated = aggregateQuantities(items).sort((a, b) =>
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
            // 1) Load variant (fresh read under SERIALIZABLE)
            const variant = await tx.productVariant.findFirst({
              where: { id: item.variantId, storeId },
            });
            if (!variant) {
              throw new Error("Variante não encontrada.");
            }

            // 2) Check stock before mutating
            if (variant.stockQuantity < item.quantity) {
              throw new Error(STOCK_INSUFFICIENT_MSG);
            }

            // 3) Decrease stock atomically (never negative)
            const updateResult = await tx.productVariant.updateMany({
              where: {
                id: item.variantId,
                storeId,
                stockQuantity: { gte: item.quantity },
              },
              data: {
                stockQuantity: { decrement: item.quantity },
              },
            });

            if (updateResult.count === 0) {
              throw new Error(STOCK_INSUFFICIENT_MSG);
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

          // 4) Create order and order items (nested create)
          const order = await tx.order.create({
            data: {
              resellerId,
              storeId,
              status: OrderStatus.PENDING,
              totalAmount: new Prisma.Decimal(totalAmount),
              items: {
                create: resolvedItems.map((row) => ({
                  variantId: row.variantId,
                  quantity: row.quantity,
                  unitPrice: new Prisma.Decimal(row.unitPrice),
                  lineTotal: new Prisma.Decimal(row.lineTotal),
                })),
              },
            },
            include: ORDER_WITH_ITEMS_INCLUDE,
          });

          logEvent("order.created", {
            orderId: order.id,
            resellerId,
            itemCount: resolvedItems.length,
            totalAmount,
          });

          return order;
        },
        {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        },
      );
    } catch (error) {
      if (attempt === MAX_CREATE_ORDER_RETRIES || !isRetryableSerializableError(error)) {
        throw error;
      }
    }
  }

  throw new Error("Não foi possível finalizar o pedido. Tente novamente.");
}

function isRetryableSerializableError(error: unknown) {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2034"
  );
}

export async function setOrderStatus(storeId: string, orderId: string, newStatus: OrderStatus) {
  return db.$transaction(async (tx) => {
    const order = await tx.order.findFirst({
      where: { id: orderId, storeId },
      include: { items: true },
    });

    if (!order) {
      throw new Error("Pedido não encontrado.");
    }

    if (order.status === OrderStatus.CANCELLED) {
      throw new Error("Este pedido já foi cancelado.");
    }

    if (newStatus === OrderStatus.CANCELLED) {
      if (!CANCELLABLE_STATUSES.includes(order.status)) {
        throw new Error(
          "Apenas pedidos pendentes ou em preparação podem ser cancelados.",
        );
      }

      for (const item of order.items) {
        await tx.productVariant.updateMany({
          where: { id: item.variantId, storeId },
          data: { stockQuantity: { increment: item.quantity } },
        });
        logEvent("stock.updated", {
          reason: "order_cancelled",
          orderId,
          variantId: item.variantId,
          delta: item.quantity,
        });
      }

      const updatedCount = await tx.order.updateMany({
        where: { id: orderId, storeId },
        data: { status: OrderStatus.CANCELLED },
      });
      if (updatedCount.count === 0) {
        throw new Error("Pedido não encontrado.");
      }

      const updated = await tx.order.findFirst({
        where: { id: orderId, storeId },
        include: ADMIN_ORDER_INCLUDE,
      });
      if (!updated) {
        throw new Error("Pedido não encontrado.");
      }

      logEvent("order.status_changed", {
        orderId,
        resellerId: order.resellerId,
        from: order.status,
        to: OrderStatus.CANCELLED,
      });

      return updated;
    }

    const updatedCount = await tx.order.updateMany({
      where: { id: orderId, storeId },
      data: { status: newStatus },
    });
    if (updatedCount.count === 0) {
      throw new Error("Pedido não encontrado.");
    }

    const updated = await tx.order.findFirst({
      where: { id: orderId, storeId },
      include: ADMIN_ORDER_INCLUDE,
    });
    if (!updated) {
      throw new Error("Pedido não encontrado.");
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

export async function getResellerOrders(storeId: string, resellerId: string) {
  return db.order.findMany({
    where: { storeId, resellerId },
    include: ORDER_WITH_ITEMS_INCLUDE,
    orderBy: { createdAt: "desc" },
  });
}

export async function getAdminOrders(storeId: string) {
  return db.order.findMany({
    where: { storeId },
    include: ADMIN_ORDER_INCLUDE,
    orderBy: { createdAt: "desc" },
  });
}
