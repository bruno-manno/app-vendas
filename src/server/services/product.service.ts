import { db } from "@/server/db/client";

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
