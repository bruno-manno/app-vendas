import { OrderStatus, Prisma } from "@prisma/client";
import { db } from "@/server/db/client";

const PAID_FLOW_STATUSES: OrderStatus[] = [
  OrderStatus.PAID,
  OrderStatus.SHIPPED,
  OrderStatus.RECEIVED,
  OrderStatus.ARCHIVED,
];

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

export async function findResellerOrderById(storeId: string, resellerId: string, orderId: string) {
  return db.order.findFirst({
    where: { id: orderId, storeId, resellerId },
    include: ORDER_WITH_ITEMS_INCLUDE,
  });
}

export type AdminOrderListFilters = {
  status?: OrderStatus;
  resellerId?: string;
  from?: Date;
  to?: Date;
};

export async function findAdminOrders(
  storeId: string,
  params: { skip: number; take: number },
  filters?: AdminOrderListFilters,
) {
  const where: Prisma.OrderWhereInput = { storeId };
  if (filters?.status) {
    where.status = filters.status;
  }
  if (filters?.resellerId) {
    where.resellerId = filters.resellerId;
  }
  if (filters?.from || filters?.to) {
    where.createdAt = {};
    if (filters.from) where.createdAt.gte = filters.from;
    if (filters.to) where.createdAt.lte = filters.to;
  }
  return db.order.findMany({
    where,
    include: ADMIN_ORDER_INCLUDE,
    orderBy: { createdAt: "desc" },
    skip: params.skip,
    take: params.take,
  });
}

export async function aggregateTopProducts(
  storeId: string,
  take: number,
  period?: { from: Date; to: Date },
) {
  const orderWhere: Prisma.OrderWhereInput = {
    storeId,
    status: { in: PAID_FLOW_STATUSES },
  };
  if (period) {
    orderWhere.OR = [
      { paidAt: { gte: period.from, lte: period.to } },
      { paidAt: null, createdAt: { gte: period.from, lte: period.to } },
    ];
  }

  const rows = await db.orderItem.groupBy({
    by: ["variantId"],
    where: {
      order: orderWhere,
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

export async function createPaidOrderWithItems(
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
    stripeCheckoutSessionId: string;
    stripePaymentIntentId: string | null;
    stripeFeeAmount: number | null;
    paidAt: Date;
    referralSlug?: string;
    orderSource?: string;
  },
) {
  return tx.order.create({
    data: {
      resellerId: params.resellerId,
      storeId: params.storeId,
      status: OrderStatus.PAID,
      totalAmount: new Prisma.Decimal(params.totalAmount),
      idempotencyKey: params.idempotencyKey,
      stripeCheckoutSessionId: params.stripeCheckoutSessionId,
      stripePaymentIntentId: params.stripePaymentIntentId,
      stripeFeeAmount:
        params.stripeFeeAmount != null ? new Prisma.Decimal(params.stripeFeeAmount) : null,
      paidAt: params.paidAt,
      referralSlug: params.referralSlug,
      orderSource: params.orderSource,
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
  cancelReason?: string | null,
) {
  return tx.order.updateMany({
    where: { id: orderId, storeId },
    data: { status, ...(cancelReason !== undefined ? { cancelReason } : {}) },
  });
}

export async function findOrderByStripeSessionId(sessionId: string) {
  return db.order.findFirst({
    where: { stripeCheckoutSessionId: sessionId },
    include: ORDER_WITH_ITEMS_INCLUDE,
  });
}

export async function findOrderByIdForStore(storeId: string, orderId: string) {
  return db.order.findFirst({
    where: { id: orderId, storeId },
    include: ADMIN_ORDER_INCLUDE,
  });
}

/** Archive orders in paid flow whose createdAt is strictly before the given instant (e.g. start of month). */
export async function archivePaidOrdersBefore(storeId: string, before: Date) {
  return db.order.updateMany({
    where: {
      storeId,
      status: { in: PAID_FLOW_STATUSES },
      createdAt: { lt: before },
    },
    data: { status: OrderStatus.ARCHIVED },
  });
}

export type StripePaymentListFilter = {
  from?: Date;
  to?: Date;
  resellerId?: string;
};

export async function findStripePaymentsForAdmin(
  storeId: string,
  filters: StripePaymentListFilter,
  params: { skip: number; take: number },
) {
  const where: Prisma.OrderWhereInput = {
    storeId,
    stripeCheckoutSessionId: { not: null },
    status: { in: PAID_FLOW_STATUSES },
  };
  if (filters.resellerId) {
    where.resellerId = filters.resellerId;
  }
  if (filters.from || filters.to) {
    where.paidAt = {};
    if (filters.from) where.paidAt.gte = filters.from;
    if (filters.to) where.paidAt.lte = filters.to;
  }

  return db.order.findMany({
    where,
    include: {
      reseller: { select: { id: true, name: true, email: true } },
    },
    orderBy: { paidAt: "desc" },
    skip: params.skip,
    take: params.take,
  });
}
