"use client";

import { useState } from "react";
import type { CartVariants } from "@/lib/cart/cart";
import { addToCart } from "@/lib/cart/cart";

type Props = {
  productId: string;
  productName: string;
  price: number;
  variants: CartVariants;
  link: string;
  isOutOfStock?: boolean;
  disabled?: boolean;
};

export function AddToCartButton({
  productId,
  productName,
  price,
  variants,
  link,
  isOutOfStock = false,
  disabled = false,
}: Props) {
  const [message, setMessage] = useState("");

  function handleAddToCart() {
    addToCart({
      productId,
      productName,
      quantity: 1,
      price,
      variants,
      link,
      isOutOfStock,
    });

    setMessage("Produto adicionado ao carrinho");
    window.setTimeout(() => setMessage(""), 2500);
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        disabled={disabled}
        onClick={handleAddToCart}
        className="inline-flex w-full items-center justify-center rounded-xl bg-zinc-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-zinc-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-zinc-300 disabled:text-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300 dark:disabled:bg-zinc-800 dark:disabled:text-zinc-300"
      >
        Adicionar ao carrinho
      </button>
      {message ? <p className="text-xs text-zinc-600 dark:text-zinc-400">{message}</p> : null}
    </div>
  );
}
