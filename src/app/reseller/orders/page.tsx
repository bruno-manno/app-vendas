"use client";

import { useEffect, useState } from "react";
import type { OrderStatus } from "@prisma/client";
import { OrderStatusBadge } from "@/components/OrderStatusBadge";

type ResellerOrder = {
  id: string;
  status: OrderStatus;
  totalAmount: number;
  createdAt: string;
  items: Array<{
    id: string;
    quantity: number;
    variant: {
      size: string;
      color: string;
      product: { name: string };
    };
  }>;
};

export default function ResellerOrdersPage() {
  const [orders, setOrders] = useState<ResellerOrder[]>([]);

  useEffect(() => {
    fetch("/api/reseller/orders")
      .then((response) => response.json())
      .then((data) => setOrders(data));
  }, []);

  return (
    <div className="mx-auto w-full max-w-3xl p-4">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-semibold">Meus pedidos</h1>
        <a className="text-sm underline" href="/reseller/catalog">
          Voltar ao catálogo
        </a>
      </div>
      <div className="space-y-3">
        {orders.map((order) => (
          <article key={order.id} className="rounded border p-3">
            <div className="flex items-center justify-between">
              <p className="text-sm">#{order.id.slice(0, 8)}</p>
              <OrderStatusBadge status={order.status} />
            </div>
            <p className="mt-2 text-sm">
              Total: R$ {Number(order.totalAmount).toFixed(2)}
            </p>
            <ul className="mt-2 space-y-1 text-sm text-zinc-700">
              {order.items.map((item) => (
                <li key={item.id}>
                  {item.variant.product.name} — {item.variant.size}/{item.variant.color} ×{" "}
                  {item.quantity}
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </div>
  );
}
