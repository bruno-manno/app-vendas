"use client";

import { useMemo, useState } from "react";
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

  return (
    <div className="space-y-2">
      <label className="block text-xs font-medium text-zinc-700">Tamanho / cor</label>
      <select
        className="w-full rounded border p-2 text-sm"
        value={selectedVariantId}
        onChange={(event) => setSelectedVariantId(event.target.value)}
      >
        <option value="">Selecione tamanho e cor</option>
        {variants.map((variant) => (
          <option key={variant.id} value={variant.id}>
            {variant.size} / {variant.color} — Estoque: {variant.stockQuantity} — R${" "}
            {Number(variant.resellerPrice).toFixed(2)}
          </option>
        ))}
      </select>

      <label className="block text-xs font-medium text-zinc-700">Quantidade</label>
      <input
        className="w-full rounded border p-2 text-sm"
        type="number"
        min={1}
        value={quantity}
        onChange={(event) => setQuantity(Number(event.target.value))}
      />

      <button
        className="w-full rounded bg-black p-2 text-sm font-medium text-white disabled:opacity-40"
        disabled={!selectedVariant || quantity < 1}
        onClick={() => selectedVariant && onSelect(selectedVariant, quantity)}
        type="button"
      >
        Adicionar ao carrinho
      </button>
    </div>
  );
}
