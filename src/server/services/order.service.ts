import { Prisma, OrderStatus } from "@prisma/client";
import { db } from "@/server/db/client";

type CheckoutItem = {
  variantId: string;
  quantity: number;
};

export async function createOrderForReseller(
  resellerId: string,
  items: CheckoutItem[],
) {
  if (!items.length) {
    throw new Error("Cart is empty.");
  }

  return db.$transaction(async (tx) => {
    const resolvedItems = [];
    let totalAmount = 0;

    for (const item of items) {
      if (item.quantity <= 0) {
        throw new Error("Quantity must be greater than zero.");
      }

      const variant = await tx.productVariant.findUnique({
        where: { id: item.variantId },
      });

      if (!variant) {
        throw new Error(`Variant ${item.variantId} not found.`);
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
        throw new Error(`Insufficient stock for ${variant.size}/${variant.color}.`);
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
