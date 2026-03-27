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
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        const response = await fetch("/api/reseller/orders");
        const data: unknown = await response.json();
        if (cancelled) return;
        if (!response.ok || !Array.isArray(data)) {
          setOrders([]);
          setLoadError(
            response.status === 401 || response.status === 403
              ? "Faça login como revendedora para ver seus pedidos."
              : "Não foi possível carregar os pedidos.",
          );
          return;
        }
        setLoadError(null);
        setOrders(data);
      } catch {
        if (cancelled) return;
        setOrders([]);
        setLoadError("Não foi possível carregar os pedidos.");
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="mx-auto w-full max-w-3xl p-4">
      <div className="mb-4">
        <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-50">Meus pedidos</h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Acompanhe o status das suas compras.
        </p>
      </div>
      {loadError && (
        <p className="mb-3 text-sm text-amber-800" role="alert">
          {loadError}
        </p>
      )}
      <div className="space-y-3">
        {!loadError && orders.length === 0 && (
          <p className="text-sm text-zinc-600">Nenhum pedido ainda.</p>
        )}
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
