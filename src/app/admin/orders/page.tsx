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
  PREPARING: "Em preparação",
  SHIPPED: "Enviado",
  CANCELLED: "Cancelado",
};

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);

  async function loadOrders() {
    const response = await fetch("/api/admin/orders");
    if (!response.ok) return;
    const data: unknown = await response.json();
    setOrders(Array.isArray(data) ? data : []);
  }

  useEffect(() => {
    void loadOrders();
  }, []);

  async function updateStatus(orderId: string, status: OrderStatus) {
    await fetch(`/api/admin/orders/${orderId}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    await loadOrders();
  }

  return (
    <div className="mx-auto w-full max-w-4xl p-4">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-semibold">Pedidos</h1>
        <a className="text-sm underline" href="/admin/products">
          Produtos
        </a>
      </div>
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
            <div className="mt-2 flex flex-wrap gap-2">
              {workflowStatuses.map((status) => (
                <button
                  key={status}
                  type="button"
                  className="rounded border px-2 py-1 text-xs"
                  onClick={() => void updateStatus(order.id, status)}
                  disabled={order.status === "CANCELLED"}
                >
                  {statusLabel[status]}
                </button>
              ))}
              <button
                type="button"
                className="rounded border border-red-200 px-2 py-1 text-xs text-red-800"
                onClick={() => void updateStatus(order.id, "CANCELLED")}
                disabled={
                  order.status === "CANCELLED" ||
                  order.status === "SHIPPED"
                }
              >
                Cancelar pedido
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
