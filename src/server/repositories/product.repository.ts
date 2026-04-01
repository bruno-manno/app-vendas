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

const PRODUCT_LIST_INCLUDE = {
  variants: true,
  images: { orderBy: { sortOrder: "asc" as const } },
} as const;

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
    basePrice?: number | null;
    costPrice?: number | null;
    images: string[];
    variants: CreateVariantInput[];
  },
) {
  if (!input.images.length) {
    throw new AppError("BAD_REQUEST", "Adicione pelo menos uma imagem.");
  }

  return db.$transaction(async (tx) => {
    const slug = await generateUniqueProductSlug(tx, storeId, input.name);

    return tx.product.create({
      data: {
        storeId,
        name: input.name,
        slug,
        description: input.description ?? undefined,
        basePrice:
          input.basePrice != null && !Number.isNaN(input.basePrice)
            ? new Prisma.Decimal(input.basePrice)
            : undefined,
        costPrice:
          input.costPrice != null && !Number.isNaN(input.costPrice)
            ? new Prisma.Decimal(input.costPrice)
            : undefined,
        variants: {
          create: input.variants.map((v) => ({
            storeId,
            size: v.size,
            color: v.color,
            stockQuantity: v.stockQuantity,
            resellerPrice: v.resellerPrice,
          })),
        },
        images: {
          create: input.images.map((url, index) => ({
            url,
            sortOrder: index,
          })),
        },
      },
      include: PRODUCT_LIST_INCLUDE,
    });
  });
}

export async function updateProductById(
  storeId: string,
  productId: string,
  input: {
    name?: string;
    description?: string | null;
    basePrice?: number | null;
    costPrice?: number | null;
    isActive?: boolean;
    images?: string[];
  },
) {
  if (input.images && input.images.length === 0) {
    throw new AppError("BAD_REQUEST", "O produto deve ter pelo menos uma imagem.");
  }

  await db.$transaction(async (tx) => {
    const result = await tx.product.updateMany({
      where: { id: productId, storeId },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.basePrice !== undefined
          ? {
              basePrice:
                input.basePrice != null && !Number.isNaN(input.basePrice)
                  ? new Prisma.Decimal(input.basePrice)
                  : null,
            }
          : {}),
        ...(input.costPrice !== undefined
          ? {
              costPrice:
                input.costPrice != null && !Number.isNaN(input.costPrice)
                  ? new Prisma.Decimal(input.costPrice)
                  : null,
            }
          : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      },
    });
    if (result.count === 0) {
      throw new AppError("NOT_FOUND", "Produto não encontrado.");
    }

    if (input.images) {
      await tx.productImage.deleteMany({ where: { productId } });
      await tx.productImage.createMany({
        data: input.images.map((url, index) => ({
          productId,
          url,
          sortOrder: index,
        })),
      });
    }
  });

  const product = await db.product.findFirst({
    where: { id: productId, storeId },
    include: PRODUCT_LIST_INCLUDE,
  });
  if (!product) {
    throw new AppError("NOT_FOUND", "Produto não encontrado.");
  }
  return product;
}

export async function deleteProductById(storeId: string, productId: string) {
  return db.product.deleteMany({
    where: { id: productId, storeId },
  });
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
      include: PRODUCT_LIST_INCLUDE,
    });
    if (!updatedProduct) {
      throw new AppError("NOT_FOUND", "Produto não encontrado.");
    }
    return updatedProduct;
  });
}

export async function findAdminCatalogProducts(storeId: string, params: { skip: number; take: number }) {
  return db.product.findMany({
    where: { storeId },
    include: PRODUCT_LIST_INCLUDE,
    orderBy: { createdAt: "desc" },
    skip: params.skip,
    take: params.take,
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
    include: PRODUCT_LIST_INCLUDE,
    orderBy: { createdAt: "desc" },
    skip: params.skip,
    take: params.take,
  });
}

/** Tamanhos e cores distintos cadastrados pelo admin (produtos ativos da loja). */
export async function findResellerCatalogDistinctFilterOptions(storeId: string): Promise<{
  sizes: string[];
  colors: string[];
}> {
  const variantWhere: Prisma.ProductVariantWhereInput = {
    product: { storeId, isActive: true },
  };

  const [sizeRows, colorRows] = await Promise.all([
    db.productVariant.findMany({
      where: variantWhere,
      select: { size: true },
      distinct: ["size"],
    }),
    db.productVariant.findMany({
      where: variantWhere,
      select: { color: true },
      distinct: ["color"],
    }),
  ]);

  const sizes = [...new Set(sizeRows.map((r) => r.size))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  const colors = [...new Set(colorRows.map((r) => r.color))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  return { sizes, colors };
}

export async function findCatalogProductById(storeId: string, productId: string) {
  return db.product.findFirst({
    where: {
      id: productId,
      storeId,
      isActive: true,
    },
    include: PRODUCT_LIST_INCLUDE,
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
      images: { orderBy: { sortOrder: "asc" }, take: 1, select: { url: true } },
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

/** Public catalog grid: same shape as reseller listing (no auth). */
export async function findPublicCatalogProductsFullByStoreId(storeId: string) {
  return db.product.findMany({
    where: { storeId, isActive: true },
    include: PRODUCT_LIST_INCLUDE,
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
      slug: true,
      images: { orderBy: { sortOrder: "asc" }, select: { url: true } },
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
  const row = await db.product.findFirst({
    where: { slug: productSlug, isActive: true, storeId },
    select: {
      name: true,
      description: true,
      images: { orderBy: { sortOrder: "asc" }, take: 1, select: { url: true } },
    },
  });
  if (!row) return null;
  return {
    name: row.name,
    description: row.description,
    imageUrl: row.images[0]?.url ?? null,
  };
}
