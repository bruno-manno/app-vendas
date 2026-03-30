import { Prisma } from "@prisma/client";
import { AppError } from "@/core/errors";
import { slugify } from "@/lib/slug";
import { db } from "@/server/db/client";

export type CreateVariantInput = {
  size: string;
  color: string;
  stockQuantity: number;
  resellerPrice: number;
};

export async function generateUniqueProductSlug(
  tx: Prisma.TransactionClient,
  storeId: string,
  name: string,
) {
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

export async function createProductWithVariants(
  storeId: string,
  input: {
    name: string;
    description?: string;
    imageUrl?: string | null;
    variants: CreateVariantInput[];
  },
) {
  return db.$transaction(async (tx) => {
    const slug = await generateUniqueProductSlug(tx, storeId, input.name);

    return tx.product.create({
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
    throw new AppError("NOT_FOUND", "Produto não encontrado.");
  }

  const product = await db.product.findFirst({
    where: { id: productId, storeId },
  });
  if (!product) {
    throw new AppError("NOT_FOUND", "Produto não encontrado.");
  }
  return product;
}

export async function findProductImageUrl(storeId: string, productId: string) {
  return db.product.findFirst({
    where: { id: productId, storeId },
    select: { imageUrl: true },
  });
}

export async function setProductImageUrl(storeId: string, productId: string, imageUrl: string) {
  const updateResult = await db.product.updateMany({
    where: { id: productId, storeId },
    data: { imageUrl },
  });
  if (updateResult.count === 0) {
    throw new AppError("NOT_FOUND", "Produto não encontrado.");
  }
  const product = await db.product.findFirst({
    where: { id: productId, storeId },
  });
  if (!product) {
    throw new AppError("NOT_FOUND", "Produto não encontrado.");
  }
  return product;
}

export async function findProductIdInStore(storeId: string, productId: string) {
  return db.product.findFirst({
    where: { id: productId, storeId },
    select: { id: true },
  });
}

export async function upsertProductVariants(storeId: string, productId: string, variants: CreateVariantInput[]) {
  const product = await findProductIdInStore(storeId, productId);
  if (!product) {
    throw new AppError("NOT_FOUND", "Produto não encontrado.");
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
      throw new AppError("NOT_FOUND", "Produto não encontrado.");
    }
    return updatedProduct;
  });
}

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

/** Public catalog listing: active products with variant price/stock summaries. */
export async function findPublicCatalogProductsByStoreId(storeId: string) {
  return db.product.findMany({
    where: {
      storeId,
      isActive: true,
    },
    select: {
      id: true,
      name: true,
      slug: true,
      imageUrl: true,
      variants: {
        select: {
          resellerPrice: true,
          stockQuantity: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function findPublicProductDetail(storeId: string, productSlug: string) {
  return db.product.findFirst({
    where: { slug: productSlug, isActive: true, storeId },
    select: {
      id: true,
      name: true,
      description: true,
      imageUrl: true,
      slug: true,
      variants: {
        select: {
          id: true,
          size: true,
          color: true,
          stockQuantity: true,
          resellerPrice: true,
        },
      },
    },
  });
}

export async function findPublicProductMetadata(storeId: string, productSlug: string) {
  return db.product.findFirst({
    where: { slug: productSlug, isActive: true, storeId },
    select: {
      name: true,
      description: true,
      imageUrl: true,
    },
  });
}
