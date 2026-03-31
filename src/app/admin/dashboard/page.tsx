"use client";

import { useCallback, useEffect, useState } from "react";
import type { OrderStatus } from "@prisma/client";
import Link from "next/link";
import { OrderStatusBadge } from "@/components/OrderStatusBadge";

type DashboardOrder = {
  id: string;
  status: OrderStatus;
  totalAmount: unknown;
  createdAt: string;
  reseller: { id: string; name: string; email: string };
  items: Array<{
    variant: { color: string; size: string; product: { name: string } };
  }>;
};

type TopProduct = {
  productId: string;
  name: string;
  quantitySold: number;
};

type RankRow = {
  rank: number;
  resellerId: string;
  name: string;
  totalSales: number;
};

type DashboardPayload = {
  recentOrders: DashboardOrder[];
  grossRevenue: number;
  netRevenue: number;
  topProducts: TopProduct[];
  resellerRankingMonth: RankRow[];
};

type PeriodPreset = "today" | "week" | "month" | "custom";

export default function AdminDashboardPage() {
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [period, setPeriod] = useState<PeriodPreset>("month");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");

  const load = useCallback(async () => {
    const params = new URLSearchParams();
    if (period === "custom" && customFrom && customTo) {
      params.set("from", new Date(customFrom).toISOString());
      params.set("to", new Date(`${customTo}T23:59:59.999`).toISOString());
    } else {
      params.set("period", period === "custom" ? "month" : period);
    }
    try {
      const res = await fetch(`/api/admin/dashboard?${params.toString()}`);
      const json: unknown = await res.json();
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
      setData(null);
      setError("Não foi possível carregar o painel.");
    }
  }, [period, customFrom, customTo]);

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, [load]);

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
        <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Dashboard</h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Indicadores da loja. O ranking de revendedoras é sempre do mês atual.
        </p>
      </div>

      <section className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
        <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">Período</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {(
            [
              ["today", "Hoje"],
              ["week", "Esta semana"],
              ["month", "Este mês"],
              ["custom", "Personalizado"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`rounded-lg border px-3 py-1.5 text-sm ${
                period === key
                  ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                  : "border-zinc-200 dark:border-zinc-700"
              }`}
              onClick={() => setPeriod(key)}
            >
              {label}
            </button>
          ))}
        </div>
        {period === "custom" && (
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium">De</label>
              <input
                type="date"
                className="mt-1 w-full rounded border p-2 text-sm"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
              />
            </div>
            <div>
              <label className="text-xs font-medium">Até</label>
              <input
                type="date"
                className="mt-1 w-full rounded border p-2 text-sm"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
              />
            </div>
            <button
              type="button"
              className="rounded bg-zinc-900 px-3 py-2 text-sm text-white sm:col-span-2 dark:bg-zinc-100 dark:text-zinc-900"
              onClick={() => void load()}
            >
              Aplicar período
            </button>
          </div>
        )}
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">Receita bruta</p>
          <p className="mt-1 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
            R$ {data.grossRevenue.toFixed(2)}
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">Receita líquida</p>
          <p className="mt-1 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
            R$ {data.netRevenue.toFixed(2)}
          </p>
        </div>
      </section>

      <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">Produtos mais vendidos</h2>
        {data.topProducts.length === 0 ? (
          <p className="mt-2 text-sm text-zinc-600">Nenhuma venda no período.</p>
        ) : (
          <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-zinc-800 dark:text-zinc-200">
            {data.topProducts.map((p) => (
              <li key={p.productId} className="pl-1">
                <span className="font-medium">{p.name}</span>
                <span className="text-zinc-600 dark:text-zinc-400"> — {p.quantitySold} vendas</span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
          Top revendedoras do mês
        </h2>
        {data.resellerRankingMonth.length === 0 ? (
          <p className="mt-2 text-sm text-zinc-600">Nenhuma venda paga no mês.</p>
        ) : (
          <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-zinc-800 dark:text-zinc-200">
            {data.resellerRankingMonth.map((r) => (
              <li key={r.resellerId} className="pl-1">
                <span className="font-medium">{r.name}</span>
                <span className="text-zinc-600 dark:text-zinc-400">
                  {" "}
                  — R$ {r.totalSales.toFixed(2)}
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">Pedidos recentes</h2>
        {data.recentOrders.length === 0 ? (
          <p className="mt-2 text-sm text-zinc-600">Nenhum pedido ainda.</p>
        ) : (
          <ul className="mt-4 space-y-4">
            {data.recentOrders.map((order) => (
              <li
                key={order.id}
                className="rounded-lg border border-zinc-100 p-3 dark:border-zinc-800"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                      Pedido #{order.id.slice(0, 8)}
                    </p>
                    <p className="text-xs text-zinc-500">
                      Revendedora: {order.reseller.name} —{" "}
                      {new Date(order.createdAt).toLocaleString("pt-BR")}
                    </p>
                  </div>
                  <OrderStatusBadge status={order.status} />
                </div>
                <ul className="mt-2 space-y-1 text-sm text-zinc-700 dark:text-zinc-300">
                  {order.items.map((line, i) => (
                    <li key={i}>
                      Produto: {line.variant.product.name} — {line.variant.color} / {line.variant.size}
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-sm font-medium">
                  Total: R$ {Number(order.totalAmount).toFixed(2)}
                </p>
                <Link
                  href={`/admin/orders/${order.id}`}
                  className="mt-2 inline-block text-sm text-blue-600 hover:underline"
                >
                  Ver detalhes
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
