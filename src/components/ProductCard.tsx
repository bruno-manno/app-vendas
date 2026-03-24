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
    <article className="flex flex-col overflow-hidden rounded border shadow-sm">
      {product.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={product.imageUrl}
          alt={product.name}
          className="h-48 w-full object-cover"
        />
      )}
      <div className="flex flex-1 flex-col p-4">
        <h3 className="text-lg font-semibold">{product.name}</h3>
        {product.description && (
          <p className="mt-1 text-sm text-zinc-600">{product.description}</p>
        )}
        <div className="mt-2 space-y-1 text-sm text-zinc-700">
          <p>
            <span className="font-medium text-zinc-900">Variantes disponíveis:</span>{" "}
            {product.variants.length}
          </p>
          <p>
            <span className="font-medium text-zinc-900">Estoque total:</span> {totalStock}{" "}
            unidade(s)
          </p>
          <p>
            <span className="font-medium text-zinc-900">Preço para revendedora:</span> a partir de
            R$ {minPrice.toFixed(2)}
          </p>
        </div>
        <div className="mt-3 flex-1">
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
