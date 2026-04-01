"use client";

import { startTransition, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type { ResellerCartItem } from "@/lib/types";
import { hydrateResellerCartFromServer } from "@/lib/resellerCartHydrate";
import { normalizeQtyKeyInput, parseCommittedQty, qtyInputExceedsMax } from "@/lib/qtyInput";
import {
  loadResellerCart,
  removeResellerCartLine,
  RESELLER_CART_CHANGED_EVENT,
  setResellerCartQuantity,
} from "@/lib/resellerCartStorage";

function lineSubtotal(line: ResellerCartItem) {
  return line.unitPrice * line.quantity;
}

function ResellerCartPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [items, setItems] = useState<ResellerCartItem[]>([]);
  const [stockByVariantId, setStockByVariantId] = useState<Record<string, number>>({});
  const [stockNotice, setStockNotice] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [goingCheckout, setGoingCheckout] = useState(false);
  /** Permite campo vazio enquanto o usuário apaga e redigita. */
  const [qtyDraftByVariant, setQtyDraftByVariant] = useState<Record<string, string>>({});

  const syncCartFromStorage = useCallback(() => {
    const raw = loadResellerCart();
    setItems(raw);
    void hydrateResellerCartFromServer(raw).then((r) => {
      setItems(r.items);
      setStockByVariantId(r.stockByVariantId);
    });
  }, []);

  useEffect(() => {
    startTransition(() => {
      syncCartFromStorage();
      setReady(true);
    });
  }, [syncCartFromStorage]);

  useEffect(() => {
    window.addEventListener(RESELLER_CART_CHANGED_EVENT, syncCartFromStorage);
    return () => window.removeEventListener(RESELLER_CART_CHANGED_EVENT, syncCartFromStorage);
  }, [syncCartFromStorage]);

  useEffect(() => {
    const c = searchParams.get("checkout");
    if (c === "cancelled") {
      router.replace("/reseller/cart", { scroll: false });
    }
  }, [searchParams, router]);

  const subtotal = useMemo(() => items.reduce((sum, l) => sum + lineSubtotal(l), 0), [items]);

  function updateQuantity(variantId: string, rawQty: number) {
    let quantity = Math.trunc(Number(rawQty));
    if (!Number.isFinite(quantity)) return;

    const stock = stockByVariantId[variantId];
    if (stock !== undefined) {
      if (stock <= 0) {
        removeLine(variantId);
        setStockNotice("Este item ficou sem estoque e foi removido.");
        window.setTimeout(() => setStockNotice(null), 4000);
        return;
      }
      if (quantity > stock) {
        setStockNotice(`Só há ${stock} unidade(s) em estoque para esta variante.`);
        window.setTimeout(() => setStockNotice(null), 4000);
        quantity = stock;
      }
    }

    if (quantity < 1) {
      removeLine(variantId);
      return;
    }

    const next = setResellerCartQuantity(variantId, quantity);
    setItems(next);
  }

  function removeLine(variantId: string) {
    const next = removeResellerCartLine(variantId);
    setItems(next);
    setStockByVariantId((prev) => {
      const copy = { ...prev };
      delete copy[variantId];
      return copy;
    });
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

      {searchParams.get("checkout") === "cancelled" && (
        <p className="mt-3 text-sm text-amber-800 dark:text-amber-300" role="status">
          Pagamento cancelado.
        </p>
      )}

      {stockNotice ? (
        <p className="mt-3 text-sm text-amber-800 dark:text-amber-300" role="status">
          {stockNotice}
        </p>
      ) : null}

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
                {items.map((line) => {
                  const maxStock = stockByVariantId[line.variantId];
                  const maxAttr = maxStock !== undefined && maxStock >= 1 ? maxStock : undefined;
                  const qtyDisplay = qtyDraftByVariant[line.variantId] ?? String(line.quantity);
                  const qtyOverStock =
                    maxAttr !== undefined && qtyInputExceedsMax(qtyDisplay, maxAttr);
                  return (
                  <tr
                    key={`${line.productId}:${line.variantId}`}
                    className="border-b border-zinc-100 dark:border-zinc-800"
                  >
                    <td className="px-3 py-3 font-medium text-zinc-900 dark:text-zinc-100">{line.productName}</td>
                    <td className="px-3 py-3 text-zinc-700 dark:text-zinc-300">
                      <span className="whitespace-nowrap">{line.color}</span>
                      <span className="text-zinc-400"> · </span>
                      <span className="font-medium whitespace-nowrap">{line.size}</span>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex flex-col gap-1">
                        <input
                          type="number"
                          min={1}
                          max={maxAttr}
                          inputMode="numeric"
                          className={`w-20 rounded border bg-white p-1.5 text-sm dark:bg-zinc-900 ${
                            qtyOverStock
                              ? "border-red-500 text-red-600 dark:border-red-500 dark:text-red-400"
                              : "border-zinc-300 text-zinc-900 dark:border-zinc-600 dark:text-zinc-100"
                          }`}
                          value={qtyDisplay}
                          onChange={(e) => {
                            const next = normalizeQtyKeyInput(e.target.value);
                            if (next !== null) {
                              setQtyDraftByVariant((d) => ({ ...d, [line.variantId]: next }));
                            }
                          }}
                          onBlur={(e) => {
                            const normalized = normalizeQtyKeyInput(e.target.value);
                            const cap = maxAttr ?? 999_999;
                            const text =
                              normalized === ""
                                ? "1"
                                : normalized === null
                                  ? String(line.quantity)
                                  : normalized;
                            const q = parseCommittedQty(text, cap);
                            updateQuantity(line.variantId, q);
                            setQtyDraftByVariant((d) => {
                              const next = { ...d };
                              delete next[line.variantId];
                              return next;
                            });
                          }}
                        />
                        {maxAttr !== undefined ? (
                          <span className="text-xs text-zinc-500 dark:text-zinc-400">
                            {maxAttr === 1 ? "1 em estoque" : `${maxAttr} em estoque`}
                          </span>
                        ) : null}
                      </div>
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
                  );
                })}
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
