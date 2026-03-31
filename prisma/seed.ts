import bcrypt from "bcryptjs";
import { PrismaClient, UserRole } from "@prisma/client";
import { slugify } from "../src/lib/slug";

const prisma = new PrismaClient();

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to seed in production. Use a staging database or set NODE_ENV=development.");
  }

  const defaultStoreName = "Loja padrão";
  const defaultStoreSlug = slugify(defaultStoreName, "loja-padrao");

  const defaultStore = await prisma.store.upsert({
    where: { slug: defaultStoreSlug },
    update: { name: defaultStoreName },
    create: { name: defaultStoreName, slug: defaultStoreSlug },
  });

  const adminPassword = await bcrypt.hash("admin123", 10);
  const resellerPassword = await bcrypt.hash("reseller123", 10);

  await prisma.user.upsert({
    where: { email: "admin@example.com" },
    update: {
      passwordHash: adminPassword,
      adminDefaultHome: "DASHBOARD",
    },
    create: {
      storeId: defaultStore.id,
      name: "Admin",
      email: "admin@example.com",
      passwordHash: adminPassword,
      role: UserRole.ADMIN,
      adminDefaultHome: "DASHBOARD",
    },
  });

  await prisma.user.upsert({
    where: { email: "reseller@example.com" },
    update: {
      passwordHash: resellerPassword,
    },
    create: {
      storeId: defaultStore.id,
      name: "Revendedora Teste",
      email: "reseller@example.com",
      passwordHash: resellerPassword,
      role: UserRole.RESELLER,
    },
  });

  const productDefs = [
    {
      name: "Vestido Floral",
      slug: slugify("Vestido Floral", "vestido-floral"),
      description: "Vestido leve com estampa floral.",
      basePrice: 120,
      variants: [
        { size: "P", color: "Azul", stockQuantity: 4, resellerPrice: 99.9 },
        { size: "M", color: "Azul", stockQuantity: 3, resellerPrice: 99.9 },
        { size: "P", color: "Rosa", stockQuantity: 2, resellerPrice: 99.9 },
      ],
    },
    {
      name: "Camiseta Básica",
      slug: slugify("Camiseta Básica", "camiseta-basica"),
      description: "Camiseta de algodão.",
      basePrice: 45,
      variants: [
        { size: "P", color: "Branco", stockQuantity: 10, resellerPrice: 39.9 },
        { size: "M", color: "Preto", stockQuantity: 8, resellerPrice: 39.9 },
        { size: "G", color: "Preto", stockQuantity: 5, resellerPrice: 42.9 },
      ],
    },
    {
      name: "Calça Jeans",
      slug: slugify("Calça Jeans", "calca-jeans"),
      description: "Modelo reto, lavagem média.",
      basePrice: 180,
      variants: [
        { size: "38", color: "Azul", stockQuantity: 3, resellerPrice: 159.9 },
        { size: "40", color: "Azul", stockQuantity: 4, resellerPrice: 159.9 },
        { size: "42", color: "Azul", stockQuantity: 2, resellerPrice: 164.9 },
      ],
    },
  ];

  for (const def of productDefs) {
    const existing = await prisma.product.findFirst({
      where: { storeId: defaultStore.id, slug: def.slug },
    });
    if (existing) continue;

    await prisma.product.create({
      data: {
        storeId: defaultStore.id,
        name: def.name,
        slug: def.slug,
        description: def.description,
        basePrice: def.basePrice,
        images: {
          create: [
            {
              url: `https://placehold.co/800x600/e2e8f0/64748b?text=${encodeURIComponent(def.name)}`,
              sortOrder: 0,
            },
          ],
        },
        variants: {
          create: def.variants.map((v) => ({
            storeId: defaultStore.id,
            size: v.size,
            color: v.color,
            stockQuantity: v.stockQuantity,
            resellerPrice: v.resellerPrice,
          })),
        },
      },
    });
  }

  console.log(
    JSON.stringify({
      seeded: true,
      adminEmail: "admin@example.com",
      adminPassword: "admin123",
      resellerEmail: "reseller@example.com",
      resellerPassword: "reseller123",
    }),
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
