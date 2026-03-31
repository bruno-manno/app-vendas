"use client";

import Link from "next/link";
import type { Product } from "@/lib/types";

type Props = {
  product: Product;
};

function displayBasePrice(product: Product): string {
  if (product.basePrice != null && !Number.isNaN(Number(product.basePrice))) {
    return `R$ ${Number(product.basePrice).toFixed(2)}`;
  }
  const prices = product.variants.map((v) => Number(v.resellerPrice));
  const minPrice = prices.length ? Math.min(...prices) : 0;
  return `a partir de R$ ${minPrice.toFixed(2)}`;
}

export function CatalogProductCard({ product }: Props) {
  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
      <Link href={`/reseller/product/${product.id}`} className="relative block aspect-[4/3] w-full bg-zinc-100 dark:bg-zinc-900">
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
      </Link>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">{product.name}</h3>
        <p className="mt-2 text-sm font-medium text-zinc-800 dark:text-zinc-200">{displayBasePrice(product)}</p>
        <Link
          href={`/reseller/product/${product.id}`}
          className="mt-4 inline-flex w-full items-center justify-center rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
        >
          Ver produto
        </Link>
      </div>
    </article>
  );
}
