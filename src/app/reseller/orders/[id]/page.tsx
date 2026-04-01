"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import type { OrderStatus } from "@prisma/client";
import { OrderStatusBadge } from "@/components/OrderStatusBadge";

type OrderDetail = {
  id: string;
  status: OrderStatus;
  totalAmount: unknown;
  createdAt: string;
  cancelReason?: string | null;
  items: Array<{
    id: string;
    quantity: number;
    unitPrice: unknown;
    variant: {
      size: string;
      color: string;
      product: { name: string };
    };
  }>;
};

function formatDate(iso: string) {
  try {
    return new Intl.DateTimeFormat("pt-BR", {
      dateStyle: "short",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export default function ResellerOrderDetailPage() {
  const params = useParams();
  const id = typeof params.id === "string" ? params.id : "";
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState("CLIENTE_DESISTIU");
  const [cancelOther, setCancelOther] = useState("");
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    const run = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch(`/api/reseller/orders/${id}`);
        const data: unknown = await response.json();
        if (cancelled) return;
        if (!response.ok) {
          setOrder(null);
          setError(
            typeof data === "object" && data && "message" in data && typeof (data as { message: string }).message === "string"
              ? (data as { message: string }).message
              : "Erro ao carregar o pedido.",
          );
          return;
        }
        setOrder(data as OrderDetail);
      } catch {
        if (cancelled) return;
        setError("Erro ao carregar o pedido.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl p-4">
        <p className="text-sm text-zinc-600">Carregando pedidos...</p>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="mx-auto max-w-3xl p-4">
        <p className="text-sm text-red-700 dark:text-red-400" role="alert">
          {error ?? "Pedido não encontrado."}
        </p>
        <Link href="/reseller/orders" className="mt-4 inline-block text-sm font-medium underline">
          Voltar aos pedidos
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl p-4">
      <Link href="/reseller/orders" className="text-sm font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400">
        ← Meus pedidos
      </Link>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-50">Pedido #{order.id.slice(0, 8)}</h1>
        <OrderStatusBadge status={order.status} />
      </div>
      {order.cancelReason ? (
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">Motivo do cancelamento: {order.cancelReason}</p>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-2">
        {order.status === "PAID" ? (
          <button
            type="button"
            className="rounded-lg border border-red-300 px-4 py-2 text-sm font-medium text-red-700"
            onClick={() => setShowCancelModal(true)}
          >
            Cancelar pedido
          </button>
        ) : null}
        {order.status === "SHIPPED" ? (
          <button
            type="button"
            className="rounded-lg border border-red-300 px-4 py-2 text-sm font-medium text-red-700"
            onClick={async () => {
              setError(null);
              const response = await fetch(`/api/reseller/orders/${id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "received" }),
              });
              const data = (await response.json()) as OrderDetail & { message?: string };
              if (!response.ok) {
                setError(data.message ?? "Erro ao atualizar pedido.");
                return;
              }
              setOrder(data);
              window.dispatchEvent(new Event("orders-attention-refresh"));
            }}
          >
            Marcar como recebido
          </button>
        ) : null}
      </div>

      <div className="mt-6 overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
        <table className="w-full min-w-[480px] text-left text-sm">
          <caption className="sr-only">
            Pedido de {formatDate(order.createdAt)}, total R$ {Number(order.totalAmount).toFixed(2)}
          </caption>
          <thead className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold uppercase dark:border-zinc-800 dark:bg-zinc-900">
            <tr>
              <th className="px-3 py-2">Produto</th>
              <th className="px-3 py-2">Cor / Tamanho</th>
              <th className="px-3 py-2">Quantidade</th>
              <th className="px-3 py-2">Preço</th>
              <th className="px-3 py-2">Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item) => (
              <tr key={item.id} className="border-b border-zinc-100 dark:border-zinc-800">
                <td className="px-3 py-3">{item.variant.product.name}</td>
                <td className="px-3 py-3">
                  {item.variant.color} / {item.variant.size}
                </td>
                <td className="px-3 py-3">{item.quantity}</td>
                <td className="px-3 py-3">R$ {Number(item.unitPrice).toFixed(2)}</td>
                <td className="px-3 py-3">R$ {(Number(item.unitPrice) * item.quantity).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t border-zinc-200 bg-zinc-50 font-semibold dark:border-zinc-800 dark:bg-zinc-900">
              <td colSpan={4} className="px-3 py-2 text-right">
                Total
              </td>
              <td className="px-3 py-2">R$ {Number(order.totalAmount).toFixed(2)}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      {showCancelModal ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center">
          <div className="w-full max-w-md rounded-xl bg-white p-4 dark:bg-zinc-950">
            <h2 className="sr-only">Cancelar pedido</h2>
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
              Atenção: essa ação cancela o pedido e não pode ser desfeita.
            </p>
            <label htmlFor="reseller-cancel-reason" className="mt-3 block text-sm font-medium text-zinc-800 dark:text-zinc-200">
              Motivo do cancelamento
            </label>
            <select
              id="reseller-cancel-reason"
              className="mt-1 w-full rounded-lg border p-2.5"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
            >
              <option value="CLIENTE_DESISTIU">Cliente desistiu</option>
              <option value="ERRO_NO_PEDIDO">Erro no pedido</option>
              <option value="PRODUTO_INDISPONIVEL">Produto indisponível</option>
              <option value="OUTRO">Outro</option>
            </select>
            {cancelReason === "OUTRO" ? (
              <input
                className="mt-3 w-full rounded-lg border p-2.5"
                value={cancelOther}
                onChange={(e) => setCancelOther(e.target.value)}
                placeholder="Descreva o motivo"
              />
            ) : null}
            <div className="mt-4 flex gap-2">
              <button type="button" className="flex-1 rounded-lg border px-4 py-2.5 text-sm" onClick={() => setShowCancelModal(false)}>
                Voltar
              </button>
              <button
                type="button"
                disabled={cancelling || (cancelReason === "OUTRO" && !cancelOther.trim())}
                className="flex-1 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
                onClick={async () => {
                  setCancelling(true);
                  try {
                    const response = await fetch(`/api/reseller/orders/${id}`, {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        reason: cancelReason,
                        customReason: cancelReason === "OUTRO" ? cancelOther : undefined,
                      }),
                    });
                    const data = (await response.json()) as OrderDetail & { message?: string };
                    if (!response.ok) {
                      setError(data.message ?? "Erro ao cancelar pedido");
                    } else {
                      setOrder(data);
                      setShowCancelModal(false);
                      window.dispatchEvent(new Event("orders-attention-refresh"));
                    }
                  } catch {
                    setError("Erro ao cancelar pedido");
                  } finally {
                    setCancelling(false);
                  }
                }}
              >
                {cancelling ? "Cancelando..." : "Confirmar"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
