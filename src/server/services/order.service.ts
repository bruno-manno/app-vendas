import { Prisma, OrderStatus } from "@prisma/client";
import { db } from "@/server/db/client";

const CANCELLABLE_STATUSES: OrderStatus[] = [OrderStatus.PENDING, OrderStatus.PREPARING];

type CheckoutItem = {
  variantId: string;
  quantity: number;
};

export async function createOrderForReseller(
  resellerId: string,
  items: CheckoutItem[],
) {
  if (!items.length) {
    throw new Error("O carrinho está vazio.");
  }

  return db.$transaction(async (tx) => {
    const resolvedItems = [];
    let totalAmount = 0;

    for (const item of items) {
      if (item.quantity <= 0) {
        throw new Error("A quantidade deve ser maior que zero.");
      }

      const variant = await tx.productVariant.findUnique({
        where: { id: item.variantId },
      });

      if (!variant) {
        throw new Error("Variante não encontrada.");
      }

      const updateResult = await tx.productVariant.updateMany({
        where: {
          id: item.variantId,
          stockQuantity: { gte: item.quantity },
        },
        data: {
          stockQuantity: { decrement: item.quantity },
        },
      });

      if (updateResult.count === 0) {
        throw new Error(
          `Estoque insuficiente para ${variant.size}/${variant.color}.`,
        );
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

    const order = await tx.order.create({
      data: {
        resellerId,
        status: OrderStatus.PENDING,
        totalAmount: new Prisma.Decimal(totalAmount),
        items: {
          create: resolvedItems.map((item) => ({
            variantId: item.variantId,
            quantity: item.quantity,
            unitPrice: new Prisma.Decimal(item.unitPrice),
            lineTotal: new Prisma.Decimal(item.lineTotal),
          })),
        },
      },
      include: {
        items: {
          include: {
            variant: {
              include: {
                product: true,
              },
            },
          },
        },
      },
    });

    return order;
  });
}

export async function setOrderStatus(orderId: string, newStatus: OrderStatus) {
  return db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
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
        await tx.productVariant.update({
          where: { id: item.variantId },
          data: { stockQuantity: { increment: item.quantity } },
        });
      }

      return tx.order.update({
        where: { id: orderId },
        data: { status: OrderStatus.CANCELLED },
        include: {
          reseller: {
            select: { id: true, name: true, email: true },
          },
          items: {
            include: {
              variant: {
                include: { product: true },
              },
            },
          },
        },
      });
    }

    return tx.order.update({
      where: { id: orderId },
      data: { status: newStatus },
      include: {
        reseller: {
          select: { id: true, name: true, email: true },
        },
        items: {
          include: {
            variant: {
              include: { product: true },
            },
          },
        },
      },
    });
  });
}
