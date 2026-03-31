"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import type { OrderStatus } from "@prisma/client";
import { OrderStatusBadge } from "@/components/OrderStatusBadge";

type OrderDetail = {
  id: string;
  status: OrderStatus;
  totalAmount: unknown;
  createdAt: string;
  reseller: { id: string; name: string; email: string };
  items: Array<{
    quantity: number;
    unitPrice: unknown;
    lineTotal: unknown;
    variant: {
      color: string;
      size: string;
      product: { name: string };
    };
  }>;
};

export default function AdminOrderDetailPage() {
  const params = useParams();
  const id = typeof params.id === "string" ? params.id : "";
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [testStatus, setTestStatus] = useState<OrderStatus>("PAID");

  const load = useCallback(async () => {
    if (!id) return;
    const res = await fetch(`/api/admin/orders/${id}`);
    if (!res.ok) {
      setError("Pedido não encontrado.");
      return;
    }
    const data = (await res.json()) as OrderDetail;
    setOrder(data);
    setError(null);
  }, [id]);

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, [load]);

  async function updateStatus(status: OrderStatus) {
    await updateStatusInternal(status, false);
  }

  async function updateStatusInternal(status: OrderStatus, force: boolean) {
    setFeedback(null);
    const res = await fetch(`/api/admin/orders/${id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, ...(force ? { force: true } : {}) }),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      setFeedback({ type: "err", text: json.error ?? "Não foi possível atualizar." });
      return;
    }
    setFeedback({ type: "ok", text: "Pedido atualizado." });
    await load();
    window.dispatchEvent(new Event("orders-attention-refresh"));
  }

  if (error || !order) {
    return (
      <div className="p-4">
        <p className="text-sm text-red-600">{error ?? "Carregando…"}</p>
        <Link href="/admin/orders" className="mt-2 inline-block text-sm text-blue-600">
          Voltar
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-2xl p-4">
      <Link href="/admin/orders" className="text-sm text-blue-600 hover:underline">
        ← Pedidos
      </Link>
      <h1 className="mt-4 text-xl font-semibold text-zinc-900 dark:text-zinc-50">
        Pedido #{order.id.slice(0, 12)}
      </h1>
      {feedback && (
        <p
          className={`mt-2 text-sm ${feedback.type === "ok" ? "text-emerald-600" : "text-red-600"}`}
          role="status"
        >
          {feedback.text}
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <OrderStatusBadge status={order.status} />
        <span className="text-sm text-zinc-600">
          {new Date(order.createdAt).toLocaleString("pt-BR")}
        </span>
      </div>

      <p className="mt-2 text-sm">
        Revendedora: <strong>{order.reseller.name}</strong> ({order.reseller.email})
      </p>

      <ul className="mt-6 space-y-3 rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
        {order.items.map((line, i) => (
          <li key={i} className="text-sm">
            <p className="font-medium">
              {line.variant.product.name} — {line.variant.color} / {line.variant.size}
            </p>
            <p className="text-zinc-600 dark:text-zinc-400">
              Qtd {line.quantity} × R$ {Number(line.unitPrice).toFixed(2)} = R${" "}
              {Number(line.lineTotal).toFixed(2)}
            </p>
          </li>
        ))}
      </ul>

      <p className="mt-4 text-lg font-semibold">
        Total: R$ {Number(order.totalAmount).toFixed(2)}
      </p>

      <div className="mt-6 flex flex-wrap gap-2">
        {order.status !== "ARCHIVED" && (
          <>
            {order.status === "CANCELLED" && (
              <button
                type="button"
                className="rounded-lg border border-amber-400 px-4 py-2 text-sm text-amber-700 dark:text-amber-300"
                onClick={() => {
                  if (!window.confirm("Deseja descancelar este pedido e voltar para pago?")) return;
                  void updateStatus("PAID");
                }}
              >
                Descancelar pedido
              </button>
            )}
            {order.status === "PAID" && (
              <button
                type="button"
                className="rounded-lg border border-red-400 px-4 py-2 text-sm text-red-700 dark:text-red-300"
                onClick={() => void updateStatus("SHIPPED")}
              >
                Marcar como enviado
              </button>
            )}
            {order.status === "PAID" && (
              <button
                type="button"
                className="rounded-lg border border-red-400 px-4 py-2 text-sm text-red-700 dark:text-red-300"
                onClick={() => {
                  if (!window.confirm("Tem certeza que deseja cancelar este pedido?")) return;
                  void updateStatus("CANCELLED");
                }}
              >
                Cancelar pedido
              </button>
            )}
            <button
              type="button"
              className="rounded-lg border border-zinc-400 px-4 py-2 text-sm"
              onClick={() => void updateStatus("ARCHIVED")}
            >
              Arquivar pedido
            </button>
          </>
        )}
      </div>

      <div className="mt-4 rounded-lg border border-amber-300 bg-amber-50/60 p-3 dark:border-amber-800 dark:bg-amber-950/30">
        <p className="text-xs font-semibold uppercase tracking-wide text-amber-800 dark:text-amber-200">
          Modo teste (admin)
        </p>
        <p className="mt-1 text-xs text-amber-700 dark:text-amber-300">
          Permite forcar status para qualquer valor, ignorando regras normais.
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <select
            className="rounded border border-amber-300 bg-white px-2 py-1 text-xs dark:border-amber-800 dark:bg-zinc-900"
            value={testStatus}
            onChange={(e) => setTestStatus(e.target.value as OrderStatus)}
          >
            <option value="PENDING">Legado</option>
            <option value="PAID">Pago</option>
            <option value="SHIPPED">Enviado</option>
            <option value="RECEIVED">Recebido</option>
            <option value="CANCELLED">Cancelado</option>
            <option value="ARCHIVED">Arquivado</option>
          </select>
          <button
            type="button"
            className="rounded border border-amber-400 px-2 py-1 text-xs text-amber-800 dark:text-amber-200"
            onClick={() => {
              if (!window.confirm("Aplicar mudança de status em modo teste?")) return;
              void updateStatusInternal(testStatus, true);
            }}
          >
            Aplicar status (teste)
          </button>
        </div>
      </div>
    </div>
  );
}
