"use client";

import type { CartItem } from "@/lib/types";

type Props = {
  items: CartItem[];
  onCheckout: () => void;
  onClear: () => void;
};

export function CartDrawer({ items, onCheckout, onClear }: Props) {
  const total = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

  return (
    <section className="rounded border p-4">
      <h2 className="text-lg font-semibold">Carrinho</h2>
      <div className="mt-3 space-y-2">
        {items.length === 0 ? (
          <p className="text-sm text-zinc-600">Seu carrinho está vazio.</p>
        ) : (
          items.map((item) => (
            <div key={item.variantId} className="rounded border p-2 text-sm">
              <p className="font-medium">
                {item.productName} — {item.size}/{item.color}
              </p>
              <p>
                Qtd. {item.quantity} × R$ {item.unitPrice.toFixed(2)}
              </p>
            </div>
          ))
        )}
      </div>
      <p className="mt-3 font-semibold">Total: R$ {total.toFixed(2)}</p>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          className="rounded bg-black px-3 py-2 text-sm text-white disabled:opacity-40"
          onClick={onCheckout}
          disabled={items.length === 0}
        >
          Finalizar pedido
        </button>
        <button type="button" className="rounded border px-3 py-2 text-sm" onClick={onClear}>
          Limpar
        </button>
      </div>
    </section>
  );
}
