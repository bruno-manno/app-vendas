"use client";

import type { Product } from "@/lib/types";
import { VariantSelector } from "@/components/VariantSelector";

type Props = {
  product: Product;
  onAddToCart: (args: {
    variantId: string;
    productName: string;
    size: string;
    color: string;
    unitPrice: number;
    quantity: number;
  }) => void;
};

export function ProductCard({ product, onAddToCart }: Props) {
  const prices = product.variants.map((v) => Number(v.resellerPrice));
  const minPrice = prices.length ? Math.min(...prices) : 0;
  const totalStock = product.variants.reduce((sum, v) => sum + v.stockQuantity, 0);

  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
      <div className="relative aspect-[4/3] w-full bg-zinc-100 dark:bg-zinc-900">
        {product.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.imageUrl}
            alt={product.name}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-zinc-500">
            Sem imagem
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">{product.name}</h3>
        {product.description && (
          <p className="mt-1 line-clamp-2 text-sm text-zinc-600 dark:text-zinc-400">
            {product.description}
          </p>
        )}
        <dl className="mt-3 space-y-1 text-sm text-zinc-700 dark:text-zinc-300">
          <div className="flex justify-between gap-2">
            <dt className="text-zinc-500 dark:text-zinc-400">Variantes Disponíveis</dt>
            <dd className="font-medium text-zinc-900 dark:text-zinc-100">
              {product.variants.length}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-zinc-500 dark:text-zinc-400">Estoque Disponível</dt>
            <dd className="font-medium text-zinc-900 dark:text-zinc-100">
              {totalStock} unidade(s)
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-zinc-500 dark:text-zinc-400">Preço Revendedora</dt>
            <dd className="font-medium text-zinc-900 dark:text-zinc-100">
              a partir de R$ {minPrice.toFixed(2)}
            </dd>
          </div>
        </dl>
        <div className="mt-4 flex-1 border-t border-zinc-100 pt-4 dark:border-zinc-800">
          <VariantSelector
            variants={product.variants}
            onSelect={(variant, quantity) =>
              onAddToCart({
                variantId: variant.id,
                productName: product.name,
                size: variant.size,
                color: variant.color,
                unitPrice: Number(variant.resellerPrice),
                quantity,
              })
            }
          />
        </div>
      </div>
    </article>
  );
}
