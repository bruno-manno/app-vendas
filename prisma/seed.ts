import bcrypt from "bcryptjs";
import crypto from "crypto";
import { PrismaClient, UserRole } from "@prisma/client";
import { slugify } from "../src/lib/slug";

const prisma = new PrismaClient();

async function main() {
  if (process.env.ALLOW_DEMO_SEED !== "1") {
    throw new Error("Refusing to seed demo users. Set ALLOW_DEMO_SEED=1 for local/dev.");
  }

  const defaultStoreName = "Loja padrão";
  const defaultStoreSlug = slugify(defaultStoreName, "loja-padrao");

  const defaultStore = await prisma.store.upsert({
    where: { slug: defaultStoreSlug },
    update: { name: defaultStoreName },
    create: { name: defaultStoreName, slug: defaultStoreSlug },
  });

  const adminPasswordPlain = process.env.SEED_ADMIN_PASSWORD ?? crypto.randomBytes(9).toString("base64url");
  const resellerPasswordPlain =
    process.env.SEED_RESELLER_PASSWORD ?? crypto.randomBytes(9).toString("base64url");
  const adminPassword = await bcrypt.hash(adminPasswordPlain, 10);
  const resellerPassword = await bcrypt.hash(resellerPasswordPlain, 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@appvendas.com" },
    update: { adminDefaultHome: "DASHBOARD" },
    create: {
      storeId: defaultStore.id,
      name: "Admin",
      email: "admin@appvendas.com",
      passwordHash: adminPassword,
      role: UserRole.ADMIN,
      adminDefaultHome: "DASHBOARD",
    },
  });

  const reseller = await prisma.user.upsert({
    where: { email: "reseller@appvendas.com" },
    update: {},
    create: {
      storeId: defaultStore.id,
      name: "Reseller Demo",
      email: "reseller@appvendas.com",
      passwordHash: resellerPassword,
      role: UserRole.RESELLER,
    },
  });

  const product = await prisma.product.create({
    data: {
      storeId: defaultStore.id,
      name: "Dress Floral",
      slug: slugify("Dress Floral", "produto"),
      description: "Floral dress with lightweight fabric.",
      images: {
        create: [{ url: "https://placehold.co/600x400/e2e8f0/64748b?text=Produto", sortOrder: 0 }],
      },
      variants: {
        create: [
          { storeId: defaultStore.id, size: "P", color: "Blue", stockQuantity: 3, resellerPrice: 79.9 },
          { storeId: defaultStore.id, size: "P", color: "Pink", stockQuantity: 2, resellerPrice: 79.9 },
          { storeId: defaultStore.id, size: "M", color: "Blue", stockQuantity: 4, resellerPrice: 79.9 },
          { storeId: defaultStore.id, size: "M", color: "Pink", stockQuantity: 1, resellerPrice: 79.9 },
        ],
      },
    },
  });

  console.log({
    seeded: true,
    adminId: admin.id,
    resellerId: reseller.id,
    productId: product.id,
    adminPassword: adminPasswordPlain,
    resellerPassword: resellerPasswordPlain,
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
