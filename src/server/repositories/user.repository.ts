import { OrderStatus, UserRole } from "@prisma/client";
import { db } from "@/server/db/client";
import { slugify } from "@/lib/slug";

const COMMISSION_ORDER_STATUSES: OrderStatus[] = [
  OrderStatus.PAID,
  OrderStatus.SHIPPED,
  OrderStatus.RECEIVED,
  OrderStatus.ARCHIVED,
];

export async function findResellers(storeId: string, params: { skip: number; take: number }) {
  return db.user.findMany({
    where: { storeId, role: UserRole.RESELLER },
    select: { id: true, name: true, email: true, resellerSlug: true },
    orderBy: { createdAt: "asc" },
    skip: params.skip,
    take: params.take,
  });
}

export async function findResellersWithStats(
  storeId: string,
  params: { skip: number; take: number },
) {
  const resellers = await db.user.findMany({
    where: { storeId, role: UserRole.RESELLER },
    select: { id: true, name: true, email: true, resellerSlug: true },
    orderBy: { createdAt: "asc" },
    skip: params.skip,
    take: params.take,
  });

  const resellerIds = resellers.map((r) => r.id);
  if (!resellerIds.length) return [];

  const orderAgg = await db.order.groupBy({
    by: ["resellerId"],
    where: {
      storeId,
      resellerId: { in: resellerIds },
      status: { in: COMMISSION_ORDER_STATUSES },
    },
    _count: { id: true },
    _sum: { totalAmount: true },
  });

  const latestStripeByReseller = await db.order.findMany({
    where: {
      storeId,
      resellerId: { in: resellerIds },
      stripePaymentIntentId: { not: null },
      status: { in: COMMISSION_ORDER_STATUSES },
    },
    select: {
      resellerId: true,
      stripePaymentIntentId: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
  });

  const aggMap = new Map(
    orderAgg.map((row) => [
      row.resellerId,
      {
        salesCount: Number(row._count?.id ?? 0),
        gross: Number(row._sum?.totalAmount ?? 0),
      },
    ]),
  );

  const stripeMap = new Map<string, string>();
  for (const row of latestStripeByReseller) {
    if (!stripeMap.has(row.resellerId) && row.stripePaymentIntentId) {
      stripeMap.set(row.resellerId, row.stripePaymentIntentId);
    }
  }

  return resellers.map((reseller) => {
    const agg = aggMap.get(reseller.id) ?? { salesCount: 0, gross: 0 };
    return {
      ...reseller,
      salesCount: agg.salesCount,
      commissionTotal: agg.gross * 0.1,
      stripeCode: stripeMap.get(reseller.id) ?? null,
    };
  });
}

export async function findResellersByName(storeId: string) {
  return db.user.findMany({
    where: { storeId, role: UserRole.RESELLER },
    select: { id: true, name: true, email: true, resellerSlug: true },
    orderBy: { name: "asc" },
  });
}

export async function ensureUniqueResellerSlug(storeId: string, nameOrSlug: string, userId?: string) {
  const base = slugify(nameOrSlug, "revendedora");
  let suffix = 0;
  while (suffix < 200) {
    const candidate = suffix === 0 ? base : `${base}-${suffix + 1}`;
    const existing = await db.user.findFirst({
      where: {
        storeId,
        resellerSlug: candidate,
        ...(userId ? { NOT: { id: userId } } : {}),
      },
      select: { id: true },
    });
    if (!existing) return candidate;
    suffix += 1;
  }
  return `${base}-${Date.now()}`;
}

export async function findResellerBySlug(storeId: string, resellerSlug: string) {
  return db.user.findFirst({
    where: { storeId, role: UserRole.RESELLER, resellerSlug },
    select: {
      id: true,
      name: true,
      email: true,
      resellerSlug: true,
      shareMessage: true,
      profileImageUrl: true,
    },
  });
}

export async function findResellerPublicBySlug(resellerSlug: string) {
  return db.user.findFirst({
    where: { role: UserRole.RESELLER, resellerSlug },
    select: {
      id: true,
      name: true,
      storeId: true,
      resellerSlug: true,
      shareMessage: true,
    },
  });
}

/** Revendedoras com slug público (catálogo compartilhável). */
export async function listPublicCatalogResellers(): Promise<
  Array<{ name: string; resellerSlug: string }>
> {
  const rows = await db.user.findMany({
    where: {
      role: UserRole.RESELLER,
      resellerSlug: { not: null },
    },
    select: { name: true, resellerSlug: true },
    orderBy: { name: "asc" },
  });
  return rows.filter(
    (r): r is { name: string; resellerSlug: string } =>
      typeof r.resellerSlug === "string" && r.resellerSlug.trim().length >= 2,
  );
}

export async function updateResellerProfile(
  userId: string,
  data: {
    email?: string;
    passwordHash?: string;
    profileImageUrl?: string;
    shareMessage?: string;
    resellerSlug?: string;
    twoFactorEnabled?: boolean;
  },
) {
  return db.user.update({
    where: { id: userId },
    data,
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      storeId: true,
      profileImageUrl: true,
      resellerSlug: true,
      shareMessage: true,
      twoFactorEnabled: true,
    },
  });
}
