import { OrderStatus, Prisma } from "@prisma/client";
import { db } from "@/server/db/client";

export const ORDER_WITH_ITEMS_INCLUDE = {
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

export const ADMIN_ORDER_INCLUDE = {
  ...ORDER_WITH_ITEMS_INCLUDE,
  reseller: {
    select: { id: true, name: true, email: true },
  },
} as const;

export async function findResellerOrders(
  storeId: string,
  resellerId: string,
  params: { skip: number; take: number },
) {
  return db.order.findMany({
    where: { storeId, resellerId },
    include: ORDER_WITH_ITEMS_INCLUDE,
    orderBy: { createdAt: "desc" },
    skip: params.skip,
    take: params.take,
  });
}

export async function findAdminOrders(storeId: string, params: { skip: number; take: number }) {
  return db.order.findMany({
    where: { storeId },
    include: ADMIN_ORDER_INCLUDE,
    orderBy: { createdAt: "desc" },
    skip: params.skip,
    take: params.take,
  });
}

export async function aggregateTopProducts(storeId: string, take: number) {
  const rows = await db.orderItem.groupBy({
    by: ["variantId"],
    where: {
      order: {
        storeId,
        status: { not: OrderStatus.CANCELLED },
      },
    },
    _sum: {
      quantity: true,
    },
    orderBy: {
      _sum: {
        quantity: "desc",
      },
    },
    take,
  });

  const variantIds = rows.map((row) => row.variantId);
  const variants = variantIds.length
    ? await db.productVariant.findMany({
        where: { id: { in: variantIds }, storeId },
        select: {
          id: true,
          product: {
            select: { id: true, name: true },
          },
        },
      })
    : [];
  const byVariant = new Map(variants.map((variant) => [variant.id, variant.product]));
  const byProduct = new Map<string, { productId: string; name: string; quantitySold: number }>();

  for (const row of rows) {
    const product = byVariant.get(row.variantId);
    if (!product) continue;
    const existing = byProduct.get(product.id) ?? {
      productId: product.id,
      name: product.name,
      quantitySold: 0,
    };
    existing.quantitySold += Number(row._sum.quantity ?? 0);
    byProduct.set(product.id, existing);
  }

  return Array.from(byProduct.values()).sort((a, b) => b.quantitySold - a.quantitySold).slice(0, take);
}

export async function findOrderByIdempotencyKey(
  storeId: string,
  resellerId: string,
  idempotencyKey: string,
) {
  return db.order.findFirst({
    where: { storeId, resellerId, idempotencyKey },
    include: ORDER_WITH_ITEMS_INCLUDE,
  });
}

export async function createPendingOrderWithItems(
  tx: Prisma.TransactionClient,
  params: {
    resellerId: string;
    storeId: string;
    totalAmount: number;
    idempotencyKey?: string;
    resolvedItems: Array<{
      variantId: string;
      quantity: number;
      unitPrice: number;
      lineTotal: number;
    }>;
  },
) {
  return tx.order.create({
    data: {
      resellerId: params.resellerId,
      storeId: params.storeId,
      status: OrderStatus.PENDING,
      totalAmount: new Prisma.Decimal(params.totalAmount),
      idempotencyKey: params.idempotencyKey,
      items: {
        create: params.resolvedItems.map((row) => ({
          variantId: row.variantId,
          quantity: row.quantity,
          unitPrice: new Prisma.Decimal(row.unitPrice),
          lineTotal: new Prisma.Decimal(row.lineTotal),
        })),
      },
    },
    include: ORDER_WITH_ITEMS_INCLUDE,
  });
}

export async function findOrderWithItemsByStore(
  tx: Prisma.TransactionClient,
  storeId: string,
  orderId: string,
) {
  return tx.order.findFirst({
    where: { id: orderId, storeId },
    include: { items: true },
  });
}

export async function findOrderWithAdminInclude(
  tx: Prisma.TransactionClient,
  storeId: string,
  orderId: string,
) {
  return tx.order.findFirst({
    where: { id: orderId, storeId },
    include: ADMIN_ORDER_INCLUDE,
  });
}

export async function updateOrderStatusMany(
  tx: Prisma.TransactionClient,
  storeId: string,
  orderId: string,
  status: OrderStatus,
) {
  return tx.order.updateMany({
    where: { id: orderId, storeId },
    data: { status },
  });
}
