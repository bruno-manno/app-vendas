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
        <p className="text-sm text-zinc-600">Carregando...</p>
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
      <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">Data: {formatDate(order.createdAt)}</p>
      <p className="mt-1 text-sm font-semibold">Total: R$ {Number(order.totalAmount).toFixed(2)}</p>

      <div className="mt-6 overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
        <table className="w-full min-w-[480px] text-left text-sm">
          <thead className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold uppercase dark:border-zinc-800 dark:bg-zinc-900">
            <tr>
              <th className="px-3 py-2">Produto</th>
              <th className="px-3 py-2">Cor / Tamanho</th>
              <th className="px-3 py-2">Quantidade</th>
              <th className="px-3 py-2">Preço</th>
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
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
