"use client";

import type { ResellerCartItem } from "@/lib/types";

type Props = {
  items: ResellerCartItem[];
  onCheckout: () => void;
  onClear: () => void;
};

export function CartDrawer({ items, onCheckout, onClear }: Props) {
  const total = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

  return (
    <section className="sticky top-4 h-fit rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
      <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">Carrinho</h2>
      <div className="mt-3 space-y-2">
        {items.length === 0 ? (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">Seu carrinho está vazio.</p>
        ) : (
          items.map((item) => (
            <div
              key={item.variantId}
              className="rounded-lg border border-zinc-100 p-3 text-sm dark:border-zinc-800"
            >
              <p className="font-medium text-zinc-900 dark:text-zinc-100">
                {item.productName} — {item.size}/{item.color}
              </p>
              <p className="mt-1 text-zinc-700 dark:text-zinc-300">
                Qtd. {item.quantity} × R$ {item.unitPrice.toFixed(2)}
              </p>
            </div>
          ))
        )}
      </div>
      <p className="mt-4 border-t border-zinc-100 pt-4 text-base font-semibold text-zinc-900 dark:border-zinc-800 dark:text-zinc-50">
        Total: R$ {total.toFixed(2)}
      </p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          className="flex-1 rounded-lg bg-zinc-900 px-3 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
          onClick={onCheckout}
          disabled={items.length === 0}
        >
          Finalizar pedido
        </button>
        <button
          type="button"
          className="rounded-lg border border-zinc-300 px-3 py-2.5 text-sm font-medium text-zinc-800 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-900"
          onClick={onClear}
        >
          Limpar
        </button>
      </div>
    </section>
  );
}
