import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const DEFAULT_STORE_NAME = process.env.DEFAULT_STORE_NAME?.trim() || "Loja padrão";
const DEFAULT_STORE_SLUG =
  process.env.DEFAULT_STORE_SLUG?.trim() ||
  DEFAULT_STORE_NAME.toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "") ||
  "loja-padrao";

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
    prisma.product.updateMany({
      // Prisma schema defines `Product.storeId` as required, but the DB might still contain legacy NULLs.
      // Cast to `unknown` to allow the backfill to run without failing type-check.
      where: { storeId: null as unknown as string },
      data: { storeId: store.id },
    }),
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
    prisma.product.count({ where: { storeId: null as unknown as string } }),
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
      products: products.count,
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
