import { unlink } from "fs/promises";
import path from "path";
import { db } from "@/server/db/client";
import { Prisma } from "@prisma/client";
import { slugify } from "@/lib/slug";

async function buildUniqueProductSlug(tx: Prisma.TransactionClient, storeId: string, name: string) {
  const baseSlug = slugify(name, "produto");
  const existingSlugs = await tx.product.findMany({
    where: {
      storeId,
      slug: { startsWith: baseSlug },
    },
    select: { slug: true },
  });
  const slugPattern = new RegExp(`^${baseSlug}(?:-(\\d+))?$`);
  let maxSuffix = 1;

  for (const item of existingSlugs) {
    const match = item.slug.match(slugPattern);
    if (!match) continue;

    if (!match[1]) {
      maxSuffix = Math.max(maxSuffix, 1);
      continue;
    }

    const parsedSuffix = Number.parseInt(match[1], 10);
    if (Number.isInteger(parsedSuffix) && parsedSuffix >= 2) {
      maxSuffix = Math.max(maxSuffix, parsedSuffix);
    }
  }

  if (maxSuffix === 1 && !existingSlugs.some((item) => item.slug === baseSlug)) {
    return baseSlug;
  }

  return `${baseSlug}-${maxSuffix + 1}`;
}

export type CreateVariantInput = {
  size: string;
  color: string;
  stockQuantity: number;
  resellerPrice: number;
};

export async function createProductWithVariants(
  storeId: string,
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
    const slug = await buildUniqueProductSlug(tx, storeId, input.name);

    const product = await tx.product.create({
      data: {
        storeId,
        name: input.name,
        slug,
        description: input.description ?? undefined,
        imageUrl: input.imageUrl ?? undefined,
        variants: {
          create: input.variants.map((v) => ({
            storeId,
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
  storeId: string,
  productId: string,
  input: {
    name?: string;
    description?: string | null;
    imageUrl?: string | null;
    isActive?: boolean;
  },
) {
  const result = await db.product.updateMany({
    where: { id: productId, storeId },
    data: input,
  });
  if (result.count === 0) {
    throw new Error("Produto não encontrado.");
  }

  const product = await db.product.findFirst({
    where: { id: productId, storeId },
  });
  if (!product) {
    throw new Error("Produto não encontrado.");
  }
  return product;
}

export async function updateProductImage(storeId: string, productId: string, imageUrl: string) {
  const productBeforeUpdate = await db.product.findFirst({
    where: { id: productId, storeId },
    select: { imageUrl: true },
  });
  if (!productBeforeUpdate) {
    throw new Error("Produto não encontrado.");
  }

  const updateResult = await db.product.updateMany({
    where: { id: productId, storeId },
    data: { imageUrl },
  });
  if (updateResult.count === 0) {
    throw new Error("Produto não encontrado.");
  }
  const product = await db.product.findFirst({
    where: { id: productId, storeId },
  });
  if (!product) {
    throw new Error("Produto não encontrado.");
  }

  const previousImageUrl = productBeforeUpdate.imageUrl;
  const shouldDeletePreviousImage =
    typeof previousImageUrl === "string" &&
    previousImageUrl !== imageUrl &&
    previousImageUrl.startsWith(`/uploads/${storeId}/`);

  if (shouldDeletePreviousImage) {
    const relativeFilePath = previousImageUrl.replace(/^\/+/, "");
    const absoluteFilePath = path.join(process.cwd(), "public", relativeFilePath);
    await unlink(absoluteFilePath).catch(() => {
      // Ignore if file does not exist.
    });
  }

  return product;
}

export async function upsertProductVariants(
  storeId: string,
  productId: string,
  variants: CreateVariantInput[],
) {
  const product = await db.product.findFirst({
    where: { id: productId, storeId },
    select: { id: true },
  });
  if (!product) {
    throw new Error("Produto não encontrado.");
  }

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
          storeId,
          size: variant.size,
          color: variant.color,
          stockQuantity: variant.stockQuantity,
          resellerPrice: variant.resellerPrice,
        },
      });
    }

    const updatedProduct = await tx.product.findFirst({
      where: { id: productId, storeId },
      include: { variants: true },
    });
    if (!updatedProduct) {
      throw new Error("Produto não encontrado.");
    }
    return updatedProduct;
  });
}

export async function getCatalogProducts(filters: {
  storeId: string;
  name?: string;
  size?: string;
  color?: string;
}) {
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
  });
}
