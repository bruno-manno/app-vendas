import { OrderStatus } from "@prisma/client";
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
        where: { id: { in: variantIds } },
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
