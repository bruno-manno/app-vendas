"use client";

import { useEffect, useState } from "react";
import type { OrderStatus } from "@prisma/client";
import { OrderStatusBadge } from "@/components/OrderStatusBadge";

type DashboardOrder = {
  id: string;
  status: OrderStatus;
  totalAmount: unknown;
  createdAt: string;
  reseller: { id: string; name: string; email: string };
};

type DueReseller = {
  id: string;
  name: string;
  email: string;
  currentBalance: number;
  totalOrders: number;
  totalPayments: number;
};

type TopProduct = {
  productId: string;
  name: string;
  quantitySold: number;
};

type DashboardPayload = {
  recentOrders: DashboardOrder[];
  resellersWithDueBalance: DueReseller[];
  topProducts: TopProduct[];
};

export default function AdminDashboardPage() {
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        const res = await fetch("/api/admin/dashboard");
        const json: unknown = await res.json();
        if (cancelled) return;
        if (!res.ok) {
          setData(null);
          setError(
            res.status === 401 || res.status === 403
              ? "Faça login como administradora."
              : "Não foi possível carregar o painel.",
          );
          return;
        }
        setError(null);
        setData(json as DashboardPayload);
      } catch {
        if (cancelled) return;
        setData(null);
        setError("Não foi possível carregar o painel.");
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100">
        {error}
      </div>
    );
  }

  if (!data) {
    return <p className="text-sm text-zinc-600">Carregando…</p>;
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
          Painel administrativo
        </h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Visão rápida para a demonstração do POC.
        </p>
      </div>

      <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
          Pedidos Recentes
        </h2>
        {data.recentOrders.length === 0 ? (
          <p className="mt-2 text-sm text-zinc-600">Nenhum pedido ainda.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {data.recentOrders.map((order) => (
              <li
                key={order.id}
                className="rounded-lg border border-zinc-100 p-3 dark:border-zinc-800"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                      #{order.id.slice(0, 8)} — {order.reseller.name}
                    </p>
                    <p className="text-xs text-zinc-500">
                      {new Date(order.createdAt).toLocaleString("pt-BR")}
                    </p>
                  </div>
                  <OrderStatusBadge status={order.status} />
                </div>
                <p className="mt-2 text-sm text-zinc-700 dark:text-zinc-300">
                  Total: R$ {Number(order.totalAmount).toFixed(2)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
          Revendedoras com saldo devedor
        </h2>
        {data.resellersWithDueBalance.length === 0 ? (
          <p className="mt-2 text-sm text-zinc-600">Nenhuma revendedora em débito no momento.</p>
        ) : (
          <ul className="mt-4 space-y-2">
            {data.resellersWithDueBalance.map((r) => (
              <li
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-100 p-3 text-sm dark:border-zinc-800"
              >
                <div>
                  <p className="font-medium text-zinc-900 dark:text-zinc-100">{r.name}</p>
                  <p className="text-xs text-zinc-500">{r.email}</p>
                </div>
                <span className="font-semibold text-red-700 dark:text-red-300">
                  R$ {r.currentBalance.toFixed(2)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
          Produtos mais vendidos
        </h2>
        {data.topProducts.length === 0 ? (
          <p className="mt-2 text-sm text-zinc-600">Ainda não há vendas registradas.</p>
        ) : (
          <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-zinc-800 dark:text-zinc-200">
            {data.topProducts.map((p) => (
              <li key={p.productId} className="pl-1">
                <span className="font-medium">{p.name}</span>
                <span className="text-zinc-600 dark:text-zinc-400">
                  {" "}
                  — {p.quantitySold} unidade(s) vendida(s)
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
