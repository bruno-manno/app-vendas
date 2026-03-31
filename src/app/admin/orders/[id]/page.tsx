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
    setFeedback(null);
    const res = await fetch(`/api/admin/orders/${id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      setFeedback({ type: "err", text: json.error ?? "Não foi possível atualizar." });
      return;
    }
    setFeedback({ type: "ok", text: "Pedido atualizado." });
    await load();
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
        {order.status !== "CANCELLED" && order.status !== "ARCHIVED" && (
          <>
            {(order.status === "PENDING" || order.status === "PAID") && (
              <button
                type="button"
                className="rounded-lg border border-red-400 px-4 py-2 text-sm text-red-700 dark:text-red-300"
                onClick={() => void updateStatus("CANCELLED")}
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
    </div>
  );
}
