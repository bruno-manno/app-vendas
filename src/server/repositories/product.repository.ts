import { Prisma } from "@prisma/client";
import { db } from "@/server/db/client";

export async function findCatalogProducts(
  filters: {
    storeId: string;
    name?: string;
    size?: string;
    color?: string;
  },
  params: { skip: number; take: number },
) {
  const where: Prisma.ProductWhereInput = {
    storeId: filters.storeId,
    isActive: true,
  };

  if (filters.name) {
    where.name = { contains: filters.name, mode: "insensitive" };
  }

  if (filters.size || filters.color) {
    where.variants = {
      some: {
        ...(filters.size ? { size: filters.size } : {}),
        ...(filters.color ? { color: filters.color } : {}),
      },
    };
  }

  return db.product.findMany({
    where,
    include: { variants: true },
    orderBy: { createdAt: "desc" },
    skip: params.skip,
    take: params.take,
  });
}
