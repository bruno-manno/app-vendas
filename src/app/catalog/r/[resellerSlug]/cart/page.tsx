"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { formatPriceBRL } from "@/lib/format/price";
import { normalizeQtyKeyInput, parseCommittedQty } from "@/lib/qtyInput";
import type { ResellerCartItem } from "@/lib/types";
import {
  clearSharedCatalogCart,
  loadSharedCatalogCart,
  removeSharedCatalogLine,
  setSharedCatalogCartQuantity,
  SHARED_CATALOG_CART_CHANGED_EVENT,
} from "@/lib/sharedCatalogCartStorage";

function lineSubtotal(line: ResellerCartItem) {
  return line.unitPrice * line.quantity;
}

function SharedCatalogCartContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const resellerSlug = typeof params.resellerSlug === "string" ? params.resellerSlug : "";
  const [lines, setLines] = useState<ResellerCartItem[]>([]);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [qtyDraftByVariant, setQtyDraftByVariant] = useState<Record<string, string>>({});

  const refresh = useCallback(() => {
    setLines(loadSharedCatalogCart(resellerSlug));
  }, [resellerSlug]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    const onUpdate = () => refresh();
    window.addEventListener(SHARED_CATALOG_CART_CHANGED_EVENT, onUpdate);
    window.addEventListener("storage", onUpdate);
    return () => {
      window.removeEventListener(SHARED_CATALOG_CART_CHANGED_EVENT, onUpdate);
      window.removeEventListener("storage", onUpdate);
    };
  }, [refresh]);

  useEffect(() => {
    const c = searchParams.get("checkout");
    if (c === "success") {
      clearSharedCatalogCart(resellerSlug);
      refresh();
      setInfo("Pagamento confirmado. Obrigada pela compra!");
    } else if (c === "cancelled") {
      setInfo("Pagamento cancelado. Os itens continuam no carrinho.");
    }
  }, [searchParams, resellerSlug, refresh]);

  const total = useMemo(() => lines.reduce((sum, l) => sum + lineSubtotal(l), 0), [lines]);

  async function pay() {
    setError(null);
    if (!lines.length) return;
    setPaying(true);
    try {
      const response = await fetch("/api/public/checkout-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resellerSlug,
          items: lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity })),
          successPath: `/catalog/r/${resellerSlug}/cart?checkout=success`,
          cancelPath: `/catalog/r/${resellerSlug}/cart?checkout=cancelled`,
        }),
      });
      const data = (await response.json()) as { checkoutUrl?: string; url?: string; message?: string };
      if (!response.ok) {
        setError(data.message ?? "Não foi possível iniciar o pagamento.");
        return;
      }
      const url = data.checkoutUrl ?? data.url;
      if (url) window.location.href = url;
    } catch {
      setError("Não foi possível iniciar o pagamento.");
    } finally {
      setPaying(false);
    }
  }

  const catalogHref = `/catalog/r/${resellerSlug}`;

  return (
    <main className="mx-auto w-full max-w-lg p-4 pb-24">
      <Link href={catalogHref} className="text-sm text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100">
        ← Voltar ao catálogo
      </Link>
      <h1 className="mt-3 text-xl font-semibold text-zinc-900 dark:text-zinc-50">Carrinho</h1>

      {info ? (
        <p className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-100">
          {info}
        </p>
      ) : null}
      {error ? (
        <p className="mt-4 text-sm text-red-600 dark:text-red-400" role="alert">
          {error}
        </p>
      ) : null}

      {lines.length === 0 ? (
        <p className="mt-8 text-sm text-zinc-600 dark:text-zinc-400">Seu carrinho está vazio.</p>
      ) : (
        <ul className="mt-6 space-y-4">
          {lines.map((line) => {
            const qtyDisplay = qtyDraftByVariant[line.variantId] ?? String(line.quantity);
            return (
            <li
              key={line.variantId}
              className="rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-950"
            >
              <div className="flex justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-medium text-zinc-900 dark:text-zinc-50">{line.productName}</p>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400">
                    {line.color} · {line.size}
                  </p>
                  <p className="mt-1 text-sm text-zinc-800 dark:text-zinc-200">
                    {formatPriceBRL(line.unitPrice)} cada
                  </p>
                </div>
                <button
                  type="button"
                  className="shrink-0 text-xs text-red-600 hover:underline dark:text-red-400"
                  onClick={() => {
                    removeSharedCatalogLine(resellerSlug, line.variantId);
                    refresh();
                  }}
                >
                  Remover
                </button>
              </div>
              <div className="mt-3 flex items-center gap-2">
                <label className="text-xs text-zinc-600 dark:text-zinc-400" htmlFor={`qty-${line.variantId}`}>
                  Qtd
                </label>
                <input
                  id={`qty-${line.variantId}`}
                  type="number"
                  min={1}
                  inputMode="numeric"
                  value={qtyDisplay}
                  onChange={(e) => {
                    const next = normalizeQtyKeyInput(e.target.value);
                    if (next !== null) {
                      setQtyDraftByVariant((d) => ({ ...d, [line.variantId]: next }));
                    }
                  }}
                  onBlur={(e) => {
                    const normalized = normalizeQtyKeyInput(e.target.value);
                    const text =
                      normalized === ""
                        ? "1"
                        : normalized === null
                          ? String(line.quantity)
                          : normalized;
                    const q = parseCommittedQty(text, 999_999);
                    setSharedCatalogCartQuantity(resellerSlug, line.variantId, q);
                    setQtyDraftByVariant((d) => {
                      const next = { ...d };
                      delete next[line.variantId];
                      return next;
                    });
                    refresh();
                  }}
                  className="w-16 rounded-md border border-zinc-300 bg-white px-2 py-1 text-sm dark:border-zinc-600 dark:bg-zinc-900"
                />
                <span className="ml-auto text-sm font-medium text-zinc-900 dark:text-zinc-50">
                  {formatPriceBRL(lineSubtotal(line))}
                </span>
              </div>
            </li>
            );
          })}
        </ul>
      )}

      {lines.length > 0 ? (
        <div className="mt-6 space-y-3 border-t border-zinc-200 pt-4 dark:border-zinc-800">
          <div className="flex justify-between text-base font-semibold text-zinc-900 dark:text-zinc-50">
            <span>Total</span>
            <span>{formatPriceBRL(total)}</span>
          </div>
          <button
            type="button"
            disabled={paying}
            onClick={() => void pay()}
            className="w-full rounded-lg bg-zinc-900 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
          >
            {paying ? "Redirecionando…" : "Pagar com cartão"}
          </button>
        </div>
      ) : null}
    </main>
  );
}

export default function SharedCatalogCartPage() {
  return (
    <Suspense fallback={<p className="p-4 text-sm text-zinc-600">Carregando carrinho…</p>}>
      <SharedCatalogCartContent />
    </Suspense>
  );
}
