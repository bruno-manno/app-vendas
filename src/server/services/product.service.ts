import { db } from "@/server/db/client";
import { Prisma } from "@prisma/client";

export type CreateVariantInput = {
  size: string;
  color: string;
  stockQuantity: number;
  resellerPrice: number;
};

export async function createProductWithVariants(
  input: {
    name: string;
    description?: string;
    imageUrl?: string | null;
    variants: CreateVariantInput[];
  },
) {
  if (!input.variants.length) {
    throw new Error("Adicione pelo menos uma variante.");
  }

  const seen = new Set<string>();
  for (const v of input.variants) {
    const key = `${v.size.trim().toLowerCase()}|${v.color.trim().toLowerCase()}`;
    if (seen.has(key)) {
      throw new Error("Há variantes duplicadas (mesmo tamanho e cor).");
    }
    seen.add(key);
  }

  return db.$transaction(async (tx) => {
    const product = await tx.product.create({
      data: {
        name: input.name,
        description: input.description ?? undefined,
        imageUrl: input.imageUrl ?? undefined,
        variants: {
          create: input.variants.map((v) => ({
            size: v.size,
            color: v.color,
            stockQuantity: v.stockQuantity,
            resellerPrice: v.resellerPrice,
          })),
        },
      },
      include: { variants: true },
    });

    return product;
  });
}

export async function updateProductById(
  productId: string,
  input: {
    name?: string;
    description?: string | null;
    imageUrl?: string | null;
    isActive?: boolean;
  },
) {
  return db.product.update({
    where: { id: productId },
    data: input,
  });
}

export async function updateProductImage(productId: string, imageUrl: string) {
  return db.product.update({
    where: { id: productId },
    data: { imageUrl },
  });
}

export async function upsertProductVariants(
  productId: string,
  variants: CreateVariantInput[],
) {
  return db.$transaction(async (tx) => {
    for (const variant of variants) {
      await tx.productVariant.upsert({
        where: {
          productId_size_color: {
            productId,
            size: variant.size,
            color: variant.color,
          },
        },
        update: {
          stockQuantity: variant.stockQuantity,
          resellerPrice: variant.resellerPrice,
        },
        create: {
          productId,
          size: variant.size,
          color: variant.color,
          stockQuantity: variant.stockQuantity,
          resellerPrice: variant.resellerPrice,
        },
      });
    }

    return tx.product.findUnique({
      where: { id: productId },
      include: { variants: true },
    });
  });
}

export async function getCatalogProducts(filters: {
  name?: string;
  size?: string;
  color?: string;
}) {
  const where: Prisma.ProductWhereInput = {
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
  });
}
