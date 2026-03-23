import bcrypt from "bcryptjs";
import { PrismaClient, UserRole } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const adminPassword = await bcrypt.hash("admin123", 10);
  const resellerPassword = await bcrypt.hash("reseller123", 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@appvendas.com" },
    update: {},
    create: {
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
      name: "Reseller Demo",
      email: "reseller@appvendas.com",
      passwordHash: resellerPassword,
      role: UserRole.RESELLER,
    },
  });

  const product = await prisma.product.create({
    data: {
      name: "Dress Floral",
      description: "Floral dress with lightweight fabric.",
      imageUrl: null,
      variants: {
        create: [
          { size: "P", color: "Blue", stockQuantity: 3, resellerPrice: 79.9 },
          { size: "P", color: "Pink", stockQuantity: 2, resellerPrice: 79.9 },
          { size: "M", color: "Blue", stockQuantity: 4, resellerPrice: 79.9 },
          { size: "M", color: "Pink", stockQuantity: 1, resellerPrice: 79.9 },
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
