"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type { OrderStatus } from "@prisma/client";
import { OrderStatusBadge } from "@/components/OrderStatusBadge";
import { clearResellerCart } from "@/lib/resellerCartStorage";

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

const statusPriority: Record<OrderStatus, number> = {
  SHIPPED: 0,
  PAID: 1,
  RECEIVED: 2,
  CANCELLED: 3,
  ARCHIVED: 4,
  PENDING: 5,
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

function ResellerOrdersContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [orders, setOrders] = useState<ResellerOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (searchParams.get("checkout") === "success") {
      clearResellerCart();
      setSuccessMsg("Pagamento confirmado. Seu pedido foi registrado.");
      router.replace("/reseller/orders", { scroll: false });
    }
  }, [searchParams, router]);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      setLoading(true);
      try {
        const response = await fetch("/api/reseller/orders");
        const data: unknown = await response.json();
        if (cancelled) return;
        if (!response.ok || !Array.isArray(data)) {
          setOrders([]);
          setLoadError(
            response.status === 401 || response.status === 403
              ? "Faça login como revendedora para ver seus pedidos."
              : "Erro ao carregar os pedidos",
          );
          return;
        }
        setLoadError(null);
        setOrders(data);
      } catch {
        if (cancelled) return;
        setOrders([]);
        setLoadError("Erro ao carregar os pedidos");
      } finally {
        if (!cancelled) setLoading(false);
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
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">Acompanhe o status das suas compras.</p>
      </div>

      {successMsg && (
        <p className="mb-3 text-sm text-emerald-800 dark:text-emerald-300" role="status">
          {successMsg}
        </p>
      )}

      {loading && <p className="text-sm text-zinc-600 dark:text-zinc-400">Carregando pedidos...</p>}

      {loadError && (
        <p className="mb-3 text-sm text-red-700 dark:text-red-400" role="alert">
          {loadError}
        </p>
      )}

      {!loading && !loadError && orders.length === 0 && (
        <p className="text-sm text-zinc-600 dark:text-zinc-400">Você ainda não fez nenhum pedido</p>
      )}

      {!loading && (
        <div className="space-y-3">
          {[...orders]
            .sort((a, b) => statusPriority[a.status] - statusPriority[b.status])
            .map((order) => (
            <Link
              key={order.id}
              href={`/reseller/orders/${order.id}`}
              className="block rounded-xl border border-zinc-200 p-4 transition hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-medium text-zinc-900 dark:text-zinc-50">
                  Pedido #{order.id.slice(0, 8)}
                </span>
                <OrderStatusBadge status={order.status} />
              </div>
              <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">Data: {formatDate(order.createdAt)}</p>
              <p className="mt-1 text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                Valor total: R$ {Number(order.totalAmount).toFixed(2)}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ResellerOrdersPage() {
  return (
    <Suspense fallback={<p className="p-4 text-sm text-zinc-600">Carregando pedidos...</p>}>
      <ResellerOrdersContent />
    </Suspense>
  );
}
