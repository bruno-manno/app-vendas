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
  return (
    <article className="rounded border p-4 shadow-sm">
      <h3 className="text-lg font-semibold">{product.name}</h3>
      {product.description && <p className="text-sm text-zinc-600">{product.description}</p>}
      {product.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={product.imageUrl}
          alt={product.name}
          className="mt-3 h-44 w-full rounded object-cover"
        />
      )}
      <div className="mt-3">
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
    </article>
  );
}
