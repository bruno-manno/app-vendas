import bcrypt from "bcryptjs";
import { PrismaClient, UserRole } from "@prisma/client";

const prisma = new PrismaClient();

function generateSlug(name: string) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

async function main() {
  const defaultStoreName = "Loja padrão";
  const defaultStoreSlug = generateSlug(defaultStoreName);

  const defaultStore = await prisma.store.upsert({
    where: { slug: defaultStoreSlug },
    update: { name: defaultStoreName },
    create: { name: defaultStoreName, slug: defaultStoreSlug },
  });

  const adminPassword = await bcrypt.hash("admin123", 10);
  const resellerPassword = await bcrypt.hash("reseller123", 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@appvendas.com" },
    update: {},
    create: {
      storeId: defaultStore.id,
      name: "Admin",
      email: "admin@appvendas.com",
      passwordHash: adminPassword,
      role: UserRole.ADMIN,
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
      slug: generateSlug("Dress Floral"),
      description: "Floral dress with lightweight fabric.",
      imageUrl: null,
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
