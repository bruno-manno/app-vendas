"use client";

import { startTransition, Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type { ResellerCartItem } from "@/lib/types";
import {
  loadResellerCart,
  removeResellerCartLine,
  setResellerCartQuantity,
} from "@/lib/resellerCartStorage";

function lineSubtotal(line: ResellerCartItem) {
  return line.unitPrice * line.quantity;
}

function ResellerCartPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [items, setItems] = useState<ResellerCartItem[]>([]);
  const [ready, setReady] = useState(false);
  const [goingCheckout, setGoingCheckout] = useState(false);

  useEffect(() => {
    startTransition(() => {
      setItems(loadResellerCart());
      setReady(true);
    });
  }, []);

  useEffect(() => {
    const c = searchParams.get("checkout");
    if (c === "cancelled") {
      router.replace("/reseller/cart", { scroll: false });
    }
  }, [searchParams, router]);

  const subtotal = useMemo(() => items.reduce((sum, l) => sum + lineSubtotal(l), 0), [items]);

  function updateQuantity(variantId: string, quantity: number) {
    const next = setResellerCartQuantity(variantId, quantity);
    setItems(next);
  }

  function removeLine(variantId: string) {
    const next = removeResellerCartLine(variantId);
    setItems(next);
  }

  if (!ready) {
    return (
      <div className="mx-auto max-w-3xl p-4">
        <p className="text-sm text-zinc-600">Carregando carrinho...</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl p-4">
      <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-50">Carrinho</h1>
      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">Revise os itens antes de finalizar o pedido.</p>

      {searchParams.get("checkout") === "cancelled" && (
        <p className="mt-3 text-sm text-amber-800 dark:text-amber-300" role="status">
          Pagamento cancelado.
        </p>
      )}

      {items.length === 0 ? (
        <p className="mt-6 text-sm text-zinc-600 dark:text-zinc-400">Seu carrinho está vazio.</p>
      ) : (
        <>
          <div className="mt-6 overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold uppercase text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                <tr>
                  <th className="px-3 py-2">Produto</th>
                  <th className="px-3 py-2">Variante (Cor / Tamanho)</th>
                  <th className="px-3 py-2">Quantidade</th>
                  <th className="px-3 py-2">Preço unitário</th>
                  <th className="px-3 py-2">Subtotal</th>
                  <th className="px-3 py-2" />
                </tr>
              </thead>
              <tbody>
                {items.map((line) => (
                  <tr key={line.variantId} className="border-b border-zinc-100 dark:border-zinc-800">
                    <td className="px-3 py-3 font-medium text-zinc-900 dark:text-zinc-100">{line.productName}</td>
                    <td className="px-3 py-3 text-zinc-700 dark:text-zinc-300">
                      {line.color} / {line.size}
                    </td>
                    <td className="px-3 py-3">
                      <input
                        type="number"
                        min={1}
                        className="w-20 rounded border border-zinc-300 bg-white p-1.5 text-sm dark:border-zinc-600 dark:bg-zinc-900"
                        value={line.quantity}
                        onChange={(e) => {
                          const n = Number(e.target.value);
                          if (Number.isNaN(n)) return;
                          updateQuantity(line.variantId, n);
                        }}
                      />
                    </td>
                    <td className="px-3 py-3">R$ {line.unitPrice.toFixed(2)}</td>
                    <td className="px-3 py-3 font-medium">R$ {lineSubtotal(line).toFixed(2)}</td>
                    <td className="px-3 py-3">
                      <button
                        type="button"
                        className="text-xs text-red-700 underline dark:text-red-400"
                        onClick={() => removeLine(line.variantId)}
                      >
                        Remover
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-6 rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex justify-between text-sm">
              <span className="text-zinc-600 dark:text-zinc-400">Subtotal</span>
              <span className="font-medium">R$ {subtotal.toFixed(2)}</span>
            </div>
            <div className="mt-2 flex justify-between text-base font-semibold">
              <span>Total</span>
              <span>R$ {subtotal.toFixed(2)}</span>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/reseller/catalog"
              className="inline-flex flex-1 items-center justify-center rounded-lg border border-zinc-300 bg-white px-4 py-3 text-sm font-medium text-zinc-900 dark:border-zinc-600 dark:bg-zinc-950 dark:text-zinc-100"
            >
              Continuar comprando
            </Link>
            <button
              type="button"
              disabled={goingCheckout}
              className="inline-flex flex-1 items-center justify-center rounded-lg bg-zinc-900 px-4 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900"
              onClick={() => {
                setGoingCheckout(true);
                router.push("/reseller/checkout");
              }}
            >
              {goingCheckout ? "Carregando checkout..." : "Finalizar pedido"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export default function ResellerCartPageWithSuspense() {
  return (
    <Suspense fallback={<p className="p-4 text-sm text-zinc-600">Carregando carrinho...</p>}>
      <ResellerCartPage />
    </Suspense>
  );
}
