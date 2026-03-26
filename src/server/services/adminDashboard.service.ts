import { OrderStatus, UserRole } from "@prisma/client";
import { db } from "@/server/db/client";
import { getResellerBalance } from "@/server/services/balance.service";

const RECENT_ORDERS_LIMIT = 8;
const TOP_PRODUCTS_LIMIT = 5;
const DUE_RESELLERS_LIMIT = 10;

export async function getAdminDashboardSnapshot(storeId: string) {
  const [recentOrders, resellers] = await Promise.all([
    db.order.findMany({
      where: { storeId },
      take: RECENT_ORDERS_LIMIT,
      orderBy: { createdAt: "desc" },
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
    }),
    db.user.findMany({
      where: { storeId, role: UserRole.RESELLER },
      select: { id: true, name: true, email: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const balances = await Promise.all(
    resellers.map(async (r) => {
      const b = await getResellerBalance(storeId, r.id);
      return {
        id: r.id,
        name: r.name,
        email: r.email,
        totalOrders: b.totalOrders,
        totalPayments: b.totalPayments,
        currentBalance: b.currentBalance,
      };
    }),
  );

  const resellersWithDueBalance = balances
    .filter((row) => row.currentBalance > 0)
    .sort((a, b) => b.currentBalance - a.currentBalance)
    .slice(0, DUE_RESELLERS_LIMIT);

  const orderItems = await db.orderItem.findMany({
    where: {
      order: { storeId, status: { not: OrderStatus.CANCELLED } },
    },
    select: {
      quantity: true,
      variant: {
        select: {
          product: { select: { id: true, name: true } },
        },
      },
    },
  });

  const productTotals = new Map<
    string,
    { productId: string; name: string; quantitySold: number }
  >();

  for (const row of orderItems) {
    const p = row.variant.product;
    const prev = productTotals.get(p.id) ?? {
      productId: p.id,
      name: p.name,
      quantitySold: 0,
    };
    prev.quantitySold += row.quantity;
    productTotals.set(p.id, prev);
  }

  const topProducts = Array.from(productTotals.values())
    .sort((a, b) => b.quantitySold - a.quantitySold)
    .slice(0, TOP_PRODUCTS_LIMIT);

  return {
    recentOrders,
    resellersWithDueBalance,
    topProducts,
  };
}
