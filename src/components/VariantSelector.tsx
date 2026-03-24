"use client";

import { useEffect, useMemo, useState } from "react";
import type { ProductVariant } from "@/lib/types";

type Props = {
  variants: ProductVariant[];
  onSelect: (variant: ProductVariant, quantity: number) => void;
};

export function VariantSelector({ variants, onSelect }: Props) {
  const [selectedVariantId, setSelectedVariantId] = useState<string>("");
  const [quantity, setQuantity] = useState<number>(1);

  const selectedVariant = useMemo(
    () => variants.find((variant) => variant.id === selectedVariantId),
    [variants, selectedVariantId],
  );

  const maxQty = selectedVariant?.stockQuantity ?? 0;
  const outOfStock = variants.length > 0 && variants.every((v) => v.stockQuantity <= 0);

  useEffect(() => {
    if (!selectedVariant) return;
    setQuantity((q) => Math.min(Math.max(1, q), Math.max(1, selectedVariant.stockQuantity)));
  }, [selectedVariant]);

  return (
    <div className="space-y-3">
      <div>
        <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
          Tamanho / cor
        </label>
        <select
          className="mt-1 w-full rounded-lg border border-zinc-300 bg-white p-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
          value={selectedVariantId}
          onChange={(event) => setSelectedVariantId(event.target.value)}
          disabled={outOfStock}
        >
          <option value="">
            {outOfStock ? "Sem estoque" : "Selecione tamanho e cor"}
          </option>
          {variants.map((variant) => (
            <option
              key={variant.id}
              value={variant.id}
              disabled={variant.stockQuantity <= 0}
            >
              {variant.size} / {variant.color} — Estoque: {variant.stockQuantity} — R${" "}
              {Number(variant.resellerPrice).toFixed(2)}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
          Quantidade
        </label>
        <input
          className="mt-1 w-full rounded-lg border border-zinc-300 bg-white p-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
          type="number"
          min={1}
          max={maxQty > 0 ? maxQty : 1}
          value={quantity}
          onChange={(event) => {
            const n = Number(event.target.value);
            if (Number.isNaN(n)) return;
            setQuantity(n);
          }}
          disabled={!selectedVariant || maxQty <= 0}
        />
        {selectedVariant && maxQty > 0 && (
          <p className="mt-1 text-xs text-zinc-500">Máximo: {maxQty}</p>
        )}
      </div>

      <button
        className="w-full rounded-lg bg-zinc-900 p-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
        disabled={!selectedVariant || maxQty <= 0 || quantity < 1 || quantity > maxQty}
        onClick={() => {
          if (!selectedVariant) return;
          if (quantity > selectedVariant.stockQuantity) return;
          onSelect(selectedVariant, quantity);
        }}
        type="button"
      >
        Adicionar ao Carrinho
      </button>
    </div>
  );
}
