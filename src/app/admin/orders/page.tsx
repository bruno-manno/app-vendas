"use client";

import { useEffect, useState } from "react";
import type { OrderStatus } from "@prisma/client";
import { OrderStatusBadge } from "@/components/OrderStatusBadge";

type AdminOrder = {
  id: string;
  status: OrderStatus;
  totalAmount: number;
  reseller: { name: string; email: string };
};

const workflowStatuses: OrderStatus[] = ["PENDING", "PREPARING", "SHIPPED"];

const statusLabel: Record<string, string> = {
  PENDING: "Pendente",
  PREPARING: "Preparando",
  SHIPPED: "Enviado",
  CANCELLED: "Cancelado",
};

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(
    null,
  );

  async function loadOrders() {
    const response = await fetch("/api/admin/orders");
    if (!response.ok) return;
    const data: unknown = await response.json();
    setOrders(Array.isArray(data) ? data : []);
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadOrders();
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  async function updateStatus(orderId: string, status: OrderStatus) {
    setFeedback(null);
    const response = await fetch(`/api/admin/orders/${orderId}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const payload = (await response.json()) as { error?: string };

    if (!response.ok) {
      setFeedback({
        type: "err",
        text:
          typeof payload.error === "string"
            ? payload.error
            : "Não foi possível atualizar o pedido.",
      });
      return;
    }

    setFeedback({ type: "ok", text: "Pedido atualizado." });
    await loadOrders();
  }

  function canCancel(status: OrderStatus) {
    return status === "PENDING" || status === "PREPARING";
  }

  return (
    <div className="mx-auto w-full max-w-4xl p-4">
      <div className="mb-4">
        <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-50">Pedidos</h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Atualize o status dos pedidos das revendedoras.
        </p>
      </div>
      {feedback && (
        <p
          className={`mb-3 text-sm ${feedback.type === "ok" ? "text-emerald-600" : "text-red-600"}`}
          role="status"
        >
          {feedback.text}
        </p>
      )}
      <div className="space-y-2">
        {orders.map((order) => (
          <article key={order.id} className="rounded border p-3">
            <div className="flex items-center justify-between">
              <p className="text-sm">
                #{order.id.slice(0, 8)} — {order.reseller.name}
              </p>
              <OrderStatusBadge status={order.status} />
            </div>
            <p className="mt-1 text-sm">Total: R$ {Number(order.totalAmount).toFixed(2)}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {workflowStatuses.map((status) => (
                <button
                  key={status}
                  type="button"
                  className="rounded border px-2 py-1 text-xs disabled:cursor-not-allowed disabled:opacity-40"
                  onClick={() => void updateStatus(order.id, status)}
                  disabled={order.status === "CANCELLED"}
                >
                  {statusLabel[status]}
                </button>
              ))}
              {order.status === "CANCELLED" ? (
                <span className="text-xs text-zinc-500">Pedido cancelado.</span>
              ) : canCancel(order.status) ? (
                <button
                  type="button"
                  className="rounded border border-red-400 bg-red-950/40 px-3 py-1.5 text-xs font-medium text-red-100 hover:bg-red-950/60"
                  onClick={() => void updateStatus(order.id, "CANCELLED")}
                >
                  Cancelar pedido
                </button>
              ) : (
                <span
                  className="max-w-xs text-xs text-zinc-500"
                  title="Somente pedidos pendentes ou em preparação podem ser cancelados."
                >
                  Cancelamento indisponível (pedido já enviado).
                </span>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
