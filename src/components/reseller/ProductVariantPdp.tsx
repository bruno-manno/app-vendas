"use client";

import { useMemo, useState } from "react";
import type { ProductVariant } from "@/lib/types";

type Props = {
  productId: string;
  productName: string;
  variants: ProductVariant[];
  onAddToCart: (item: {
    productId: string;
    variantId: string;
    productName: string;
    size: string;
    color: string;
    unitPrice: number;
    quantity: number;
  }) => void;
};

export function ProductVariantPdp({ productId, productName, variants, onAddToCart }: Props) {
  const [color, setColor] = useState("");
  const [size, setSize] = useState("");
  const [quantity, setQuantity] = useState(1);

  const colors = useMemo(
    () => [...new Set(variants.map((v) => v.color))].sort((a, b) => a.localeCompare(b, "pt-BR")),
    [variants],
  );

  const sizesForColor = useMemo(() => {
    if (!color) {
      return [...new Set(variants.map((v) => v.size))].sort((a, b) => a.localeCompare(b, "pt-BR"));
    }
    return [
      ...new Set(variants.filter((v) => v.color === color).map((v) => v.size)),
    ].sort((a, b) => a.localeCompare(b, "pt-BR"));
  }, [variants, color]);

  const variant = useMemo(
    () => variants.find((v) => v.color === color && v.size === size),
    [variants, color, size],
  );

  const maxQty = variant?.stockQuantity ?? 0;
  const outOfStock = variants.length > 0 && variants.every((v) => v.stockQuantity <= 0);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">Cor</label>
          <select
            className="mt-1 w-full rounded-lg border border-zinc-300 bg-white p-2.5 text-sm dark:border-zinc-700 dark:bg-zinc-900"
            value={color}
            onChange={(e) => {
              const nextColor = e.target.value;
              setColor(nextColor);
              const validSizes = nextColor
                ? [...new Set(variants.filter((v) => v.color === nextColor).map((v) => v.size))]
                : [];
              setSize((prev) => (prev && validSizes.includes(prev) ? prev : ""));
              setQuantity(1);
            }}
            disabled={outOfStock}
          >
            <option value="">{outOfStock ? "Sem estoque" : "Selecione a cor"}</option>
            {colors.map((c) => {
              const hasStock = variants.some((v) => v.color === c && v.stockQuantity > 0);
              return (
                <option key={c} value={c} disabled={!hasStock}>
                  {c}
                  {!hasStock ? " (sem estoque)" : ""}
                </option>
              );
            })}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">Tamanho</label>
          <select
            className="mt-1 w-full rounded-lg border border-zinc-300 bg-white p-2.5 text-sm dark:border-zinc-700 dark:bg-zinc-900"
            value={size}
            onChange={(e) => {
              setSize(e.target.value);
              setQuantity(1);
            }}
            disabled={outOfStock || !color}
          >
            <option value="">{color ? "Selecione o tamanho" : "Escolha a cor primeiro"}</option>
            {sizesForColor.map((s) => {
              const v = variants.find((x) => x.color === color && x.size === s);
              const stock = v?.stockQuantity ?? 0;
              return (
                <option key={s} value={s} disabled={stock <= 0}>
                  {s}
                  {stock <= 0 ? " (sem estoque)" : ""}
                </option>
              );
            })}
          </select>
        </div>
      </div>

      {variant && (
        <>
          <p className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
            R$ {Number(variant.resellerPrice).toFixed(2)}
          </p>
          <p className="text-sm text-zinc-700 dark:text-zinc-300">
            {maxQty <= 0 ? (
              <span className="font-medium text-amber-800 dark:text-amber-300">Sem estoque</span>
            ) : (
              <>
                Estoque disponível: <span className="font-semibold">{maxQty}</span>
              </>
            )}
          </p>
        </>
      )}

      <div>
        <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">Quantidade</label>
        <input
          className="mt-1 w-full max-w-[120px] rounded-lg border border-zinc-300 bg-white p-2.5 text-sm dark:border-zinc-700 dark:bg-zinc-900"
          type="number"
          min={1}
          max={maxQty > 0 ? maxQty : 1}
          value={quantity}
          onChange={(e) => {
            const n = Number(e.target.value);
            if (Number.isNaN(n)) return;
            setQuantity(n);
          }}
          disabled={!variant || maxQty <= 0}
        />
      </div>

      <button
        type="button"
        className="w-full rounded-lg bg-zinc-900 p-3 text-sm font-semibold text-white shadow-sm transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
        disabled={!variant || maxQty <= 0 || quantity < 1 || quantity > maxQty}
        onClick={() => {
          if (!variant || variant.stockQuantity <= 0) return;
          onAddToCart({
            productId,
            productName,
            variantId: variant.id,
            size: variant.size,
            color: variant.color,
            unitPrice: Number(variant.resellerPrice),
            quantity,
          });
          setQuantity(1);
        }}
      >
        {maxQty <= 0 ? "Sem estoque" : "Adicionar ao carrinho"}
      </button>
    </div>
  );
}
