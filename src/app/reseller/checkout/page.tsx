"use client";

import { startTransition, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ResellerCartItem } from "@/lib/types";
import { hydrateResellerCartFromServer } from "@/lib/resellerCartHydrate";
import { loadResellerCart } from "@/lib/resellerCartStorage";

function lineSubtotal(line: ResellerCartItem) {
  return line.unitPrice * line.quantity;
}

export default function ResellerCheckoutPage() {
  const router = useRouter();
  const [items, setItems] = useState<ResellerCartItem[]>([]);
  const [ready, setReady] = useState(false);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    startTransition(() => {
      const raw = loadResellerCart();
      setItems(raw);
      setReady(true);
      void hydrateResellerCartFromServer(raw).then((r) => setItems(r.items));
    });
  }, []);

  const subtotal = useMemo(() => items.reduce((sum, l) => sum + lineSubtotal(l), 0), [items]);

  async function pay() {
    if (items.length === 0) return;
    setPaying(true);
    setError(null);
    const idempotencyKey = crypto.randomUUID();
    try {
      const response = await fetch("/api/reseller/checkout-session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": idempotencyKey,
        },
        body: JSON.stringify({
          items: items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
          idempotencyKey,
        }),
      });
      const data = (await response.json()) as {
        error?: string;
        message?: string;
        url?: string;
        checkoutUrl?: string;
      };

      if (!response.ok) {
        setError(
          typeof data.message === "string"
            ? data.message
            : typeof data.error === "string"
              ? data.error
              : "Erro ao finalizar pedido",
        );
        setPaying(false);
        return;
      }

      const url = data.checkoutUrl ?? data.url;
      if (url) {
        window.location.href = url;
        return;
      }
      setError("Erro ao finalizar pedido");
    } catch {
      setError("Erro ao finalizar pedido");
    } finally {
      setPaying(false);
    }
  }

  if (!ready) {
    return (
      <div className="mx-auto max-w-3xl p-4">
        <p className="text-sm text-zinc-600">Carregando checkout...</p>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl p-4">
        <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-50">Confirmar pedido</h1>
        <p className="mt-4 text-sm text-zinc-600 dark:text-zinc-400">Seu carrinho está vazio.</p>
        <Link
          href="/reseller/catalog"
          className="mt-4 inline-block text-sm font-medium text-zinc-900 underline dark:text-zinc-100"
        >
          Ir ao catálogo
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl p-4">
      <button
        type="button"
        onClick={() => router.push("/reseller/cart")}
        className="text-sm font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
      >
        ← Voltar ao carrinho
      </button>

      <h1 className="mt-4 text-xl font-semibold text-zinc-900 dark:text-zinc-50">Confirmar pedido</h1>

      {error && (
        <p className="mt-4 text-sm text-red-700 dark:text-red-400" role="alert">
          {error}
        </p>
      )}

      <ul className="mt-6 space-y-3 rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
        {items.map((line) => (
          <li
            key={`${line.productId}:${line.variantId}`}
            className="flex flex-col gap-1 text-sm sm:flex-row sm:justify-between"
          >
            <span className="font-medium text-zinc-900 dark:text-zinc-50">
              {line.productName} — {line.color} · {line.size} × {line.quantity}
            </span>
            <span className="text-zinc-700 dark:text-zinc-300">R$ {lineSubtotal(line).toFixed(2)}</span>
          </li>
        ))}
      </ul>

      <div className="mt-4 flex justify-between border-t border-zinc-200 pt-4 text-base font-semibold dark:border-zinc-800">
        <span>Total</span>
        <span>R$ {subtotal.toFixed(2)}</span>
      </div>

      <button
        type="button"
        disabled={paying}
        className="mt-6 w-full rounded-lg bg-zinc-900 px-4 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
        onClick={() => void pay()}
      >
        {paying ? "Processando pagamento..." : "Pagar com cartão"}
      </button>
    </div>
  );
}
