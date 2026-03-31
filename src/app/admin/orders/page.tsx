"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { OrderStatus } from "@prisma/client";
import { OrderStatusBadge } from "@/components/OrderStatusBadge";

type AdminOrder = {
  id: string;
  status: OrderStatus;
  totalAmount: number;
  reseller: { id: string; name: string; email: string };
};

type ResellerOpt = { id: string; name: string; email: string };

const statusOptions: { value: "" | OrderStatus; label: string }[] = [
  { value: "", label: "Todos" },
  { value: "PAID", label: "Pago" },
  { value: "SHIPPED", label: "Enviado" },
  { value: "RECEIVED", label: "Recebido" },
  { value: "CANCELLED", label: "Cancelado" },
  { value: "ARCHIVED", label: "Arquivado" },
];

const statusPriority: Record<OrderStatus, number> = {
  PAID: 0,
  SHIPPED: 1,
  RECEIVED: 2,
  CANCELLED: 3,
  ARCHIVED: 4,
  PENDING: 5,
};

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [resellers, setResellers] = useState<ResellerOpt[]>([]);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [statusFilter, setStatusFilter] = useState<"" | OrderStatus>("");
  const [resellerId, setResellerId] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const loadResellers = useCallback(async () => {
    const res = await fetch("/api/admin/resellers");
    const data: unknown = await res.json();
    setResellers(Array.isArray(data) ? data : []);
  }, []);

  const loadOrders = useCallback(async () => {
    const params = new URLSearchParams();
    if (statusFilter) params.set("status", statusFilter);
    if (resellerId.trim()) params.set("resellerId", resellerId.trim());
    if (from) params.set("from", new Date(from).toISOString());
    if (to) params.set("to", new Date(`${to}T23:59:59.999`).toISOString());
    const response = await fetch(`/api/admin/orders?${params.toString()}`);
    if (!response.ok) return;
    const data: unknown = await response.json();
    setOrders(Array.isArray(data) ? data : []);
  }, [statusFilter, resellerId, from, to]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadResellers();
    }, 0);
    return () => clearTimeout(t);
  }, [loadResellers]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadOrders();
    }, 0);
    return () => clearTimeout(t);
  }, [loadOrders]);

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
    window.dispatchEvent(new Event("orders-attention-refresh"));
  }

  return (
    <div className="mx-auto w-full max-w-4xl p-4">
      <div className="mb-4">
        <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-50">Pedidos</h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">Pedidos pagos aparecem primeiro para agilizar expedição.</p>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-1.5 rounded-xl border border-zinc-200 bg-white p-2.5 dark:border-zinc-800 dark:bg-zinc-950">
        <div>
          <label className="text-[10px] font-medium uppercase tracking-wide text-zinc-500">Status</label>
          <select
            className="mt-0.5 w-full rounded-md border px-1.5 py-1 text-[11px]"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as "" | OrderStatus)}
          >
            {statusOptions.map((o) => (
              <option key={o.label} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-[10px] font-medium uppercase tracking-wide text-zinc-500">Vendedora</label>
          <select
            className="mt-0.5 w-full rounded-md border px-1.5 py-1 text-[11px]"
            value={resellerId}
            onChange={(e) => setResellerId(e.target.value)}
          >
            <option value="">Todas</option>
            {resellers.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-[10px] font-medium uppercase tracking-wide text-zinc-500">De</label>
          <input
            type="date"
            className="mt-0.5 w-full rounded-md border px-1.5 py-1 text-[11px]"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </div>
        <div>
          <label className="text-[10px] font-medium uppercase tracking-wide text-zinc-500">Até</label>
          <input
            type="date"
            className="mt-0.5 w-full rounded-md border px-1.5 py-1 text-[11px]"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </div>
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
        {[...orders]
          .sort((a, b) => statusPriority[a.status] - statusPriority[b.status])
          .map((order) => (
          <article key={order.id} className="rounded border p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm">
                  #{order.id.slice(0, 8)} — {order.reseller.name}
                </p>
                <Link href={`/admin/orders/${order.id}`} className="text-xs text-blue-600 hover:underline">
                  Ver detalhes
                </Link>
              </div>
              <OrderStatusBadge status={order.status} />
            </div>
            <p className="mt-1 text-sm">Total: R$ {Number(order.totalAmount).toFixed(2)}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {order.status !== "ARCHIVED" && (
                <>
                  {order.status === "PAID" && (
                    <button
                      type="button"
                      className="rounded border border-red-400 px-2 py-1 text-xs text-red-700 dark:text-red-300"
                      onClick={() => void updateStatus(order.id, "SHIPPED")}
                    >
                      Marcar como enviado
                    </button>
                  )}
                  {order.status === "PAID" && (
                    <button
                      type="button"
                      className="rounded border border-red-400 px-2 py-1 text-xs text-red-700 dark:text-red-300"
                      onClick={() => {
                        if (!window.confirm("Tem certeza que deseja cancelar este pedido?")) return;
                        void updateStatus(order.id, "CANCELLED");
                      }}
                    >
                      Cancelar pedido
                    </button>
                  )}
                  <button
                    type="button"
                    className="rounded border border-zinc-400 px-2 py-1 text-xs"
                    onClick={() => void updateStatus(order.id, "ARCHIVED")}
                  >
                    Arquivar pedido
                  </button>
                </>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
