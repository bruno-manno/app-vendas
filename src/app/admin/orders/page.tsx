"use client";

import { useEffect, useState } from "react";
import { OrderStatusBadge } from "@/components/OrderStatusBadge";

type AdminOrder = {
  id: string;
  status: "PENDING" | "PREPARING" | "SHIPPED";
  totalAmount: number;
  reseller: { name: string; email: string };
};

const statuses = ["PENDING", "PREPARING", "SHIPPED"] as const;

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);

  async function loadOrders() {
    const response = await fetch("/api/admin/orders");
    if (!response.ok) return;
    setOrders(await response.json());
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadOrders();
  }, []);

  async function updateStatus(orderId: string, status: (typeof statuses)[number]) {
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
        <h1 className="text-xl font-semibold">Admin orders</h1>
        <a href="/admin/products">Products</a>
      </div>
      <div className="space-y-2">
        {orders.map((order) => (
          <article key={order.id} className="rounded border p-3">
            <div className="flex items-center justify-between">
              <p className="text-sm">
                #{order.id.slice(0, 8)} - {order.reseller.name}
              </p>
              <OrderStatusBadge status={order.status} />
            </div>
            <p className="mt-1 text-sm">Total: R$ {Number(order.totalAmount).toFixed(2)}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {statuses.map((status) => (
                <button
                  key={status}
                  type="button"
                  className="rounded border px-2 py-1 text-xs"
                  onClick={() => void updateStatus(order.id, status)}
                >
                  {status}
                </button>
              ))}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
