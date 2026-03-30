import { PrismaClient } from "@prisma/client";
import { slugify } from "../../src/lib/slug";

const prisma = new PrismaClient();

const DEFAULT_STORE_NAME = process.env.DEFAULT_STORE_NAME?.trim() || "Loja padrão";
const DEFAULT_STORE_SLUG = process.env.DEFAULT_STORE_SLUG?.trim() || slugify(DEFAULT_STORE_NAME, "loja-padrao");

async function main() {
  const store = await prisma.store.upsert({
    where: { slug: DEFAULT_STORE_SLUG },
    update: { name: DEFAULT_STORE_NAME },
    create: { name: DEFAULT_STORE_NAME, slug: DEFAULT_STORE_SLUG },
    select: { id: true, name: true, slug: true },
  });

  const [users, products, variants, orders, payments] = await prisma.$transaction([
    prisma.user.updateMany({
      where: { storeId: null },
      data: { storeId: store.id },
    }),
    prisma.$executeRaw`UPDATE "Product" SET "storeId" = ${store.id} WHERE "storeId" IS NULL`,
    prisma.productVariant.updateMany({
      where: { storeId: null },
      data: { storeId: store.id },
    }),
    prisma.order.updateMany({
      where: { storeId: null },
      data: { storeId: store.id },
    }),
    prisma.payment.updateMany({
      where: { storeId: null },
      data: { storeId: store.id },
    }),
  ]);

  const [nullUsers, nullProducts, nullVariants, nullOrders, nullPayments] = await Promise.all([
    prisma.user.count({ where: { storeId: null } }),
    prisma
      .$queryRaw<Array<{ count: bigint }>>`SELECT COUNT(*)::bigint AS count FROM "Product" WHERE "storeId" IS NULL`
      .then((rows) => Number(rows[0]?.count ?? 0)),
    prisma.productVariant.count({ where: { storeId: null } }),
    prisma.order.count({ where: { storeId: null } }),
    prisma.payment.count({ where: { storeId: null } }),
  ]);

  if (nullUsers + nullProducts + nullVariants + nullOrders + nullPayments > 0) {
    throw new Error("Backfill incomplete: there are still records without storeId.");
  }

  console.log({
    defaultStore: store,
    updated: {
      users: users.count,
      products: Number(products),
      variants: variants.count,
      orders: orders.count,
      payments: payments.count,
    },
  });
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
