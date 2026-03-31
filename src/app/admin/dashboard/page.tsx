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
  const [previousData, setPreviousData] = useState<Pick<DashboardPayload, "grossRevenue" | "netRevenue"> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [period, setPeriod] = useState<PeriodPreset>("month");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [showAllTopProducts, setShowAllTopProducts] = useState(false);
  const [showAllTopResellers, setShowAllTopResellers] = useState(false);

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

      const currentPeriod = (() => {
        if (period === "custom" && customFrom && customTo) {
          const from = new Date(customFrom);
          const to = new Date(`${customTo}T23:59:59.999`);
          return { from, to };
        }
        const now = new Date();
        if (period === "today") {
          return {
            from: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0),
            to: now,
          };
        }
        if (period === "week") {
          const from = new Date(now);
          from.setDate(now.getDate() - 7);
          from.setHours(0, 0, 0, 0);
          return { from, to: now };
        }
        return {
          from: new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0),
          to: now,
        };
      })();

      const durationMs = Math.max(1, currentPeriod.to.getTime() - currentPeriod.from.getTime());
      const prevTo = new Date(currentPeriod.from.getTime() - 1);
      const prevFrom = new Date(prevTo.getTime() - durationMs);
      const prevParams = new URLSearchParams();
      prevParams.set("from", prevFrom.toISOString());
      prevParams.set("to", prevTo.toISOString());
      const prevRes = await fetch(`/api/admin/dashboard?${prevParams.toString()}`);
      if (prevRes.ok) {
        const prevJson = (await prevRes.json()) as DashboardPayload;
        setPreviousData({
          grossRevenue: prevJson.grossRevenue,
          netRevenue: prevJson.netRevenue,
        });
      } else {
        setPreviousData(null);
      }
    } catch {
      setData(null);
      setPreviousData(null);
      setError("Não foi possível carregar o painel.");
    }
  }, [period, customFrom, customTo]);

  function previousPeriodLabel() {
    if (period === "month") return "mês anterior";
    if (period === "week") return "semana anterior";
    if (period === "today") return "dia anterior";
    return "período anterior";
  }

  function previousPeriodWithArticle() {
    const label = previousPeriodLabel();
    if (label === "semana anterior") return `da ${label}`;
    return `do ${label}`;
  }

  function formatDelta(current: number, previous: number | null | undefined) {
    const prevLabel = previousPeriodLabel();
    const prevWithArticle = previousPeriodWithArticle();
    if (previous == null) {
      return { label: "Sem base de comparação", tone: "neutral" as const };
    }
    if (previous === 0) {
      if (current === 0) {
        return { label: `Sem variação vs ${prevLabel}`, tone: "neutral" as const };
      }
      return { label: `↑ acima ${prevWithArticle}`, tone: "up" as const };
    }
    const pct = ((current - previous) / previous) * 100;
    if (pct > 0) {
      return { label: `↑ ${pct.toFixed(1)}% acima ${prevWithArticle}`, tone: "up" as const };
    }
    if (pct < 0) {
      return { label: `↓ ${Math.abs(pct).toFixed(1)}% abaixo ${prevWithArticle}`, tone: "down" as const };
    }
    return { label: `Sem variação vs ${prevLabel}`, tone: "neutral" as const };
  }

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
        <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">Período</p>
        <div className="mt-2 flex flex-nowrap gap-2 overflow-x-auto pb-1">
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
              className={`rounded-md border px-2 py-1 text-xs ${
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
          <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
            <div>
              <label className="text-[10px] font-medium uppercase tracking-wide text-zinc-500">De</label>
              <input
                type="date"
                className="mt-0.5 w-full rounded-md border px-1.5 py-1 text-[11px]"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
              />
            </div>
            <div>
              <label className="text-[10px] font-medium uppercase tracking-wide text-zinc-500">Até</label>
              <input
                type="date"
                className="mt-0.5 w-full rounded-md border px-1.5 py-1 text-[11px]"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
              />
            </div>
            <button
              type="button"
              className="rounded-md bg-zinc-900 px-2.5 py-1.5 text-xs text-white sm:col-span-2 dark:bg-zinc-100 dark:text-zinc-900"
              onClick={() => void load()}
            >
              Aplicar período
            </button>
          </div>
        )}
      </section>

      <section className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">Receita bruta</p>
          <p className="mt-1 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
            R$ {data.grossRevenue.toFixed(2)}
          </p>
          <p
            className={`mt-1 text-xs ${
              formatDelta(data.grossRevenue, previousData?.grossRevenue).tone === "up"
                ? "text-emerald-600"
                : formatDelta(data.grossRevenue, previousData?.grossRevenue).tone === "down"
                  ? "text-red-600"
                  : "text-zinc-500"
            }`}
          >
            {formatDelta(data.grossRevenue, previousData?.grossRevenue).label}
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">Receita líquida</p>
          <p className="mt-1 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
            R$ {data.netRevenue.toFixed(2)}
          </p>
          <p
            className={`mt-1 text-xs ${
              formatDelta(data.netRevenue, previousData?.netRevenue).tone === "up"
                ? "text-emerald-600"
                : formatDelta(data.netRevenue, previousData?.netRevenue).tone === "down"
                  ? "text-red-600"
                  : "text-zinc-500"
            }`}
          >
            {formatDelta(data.netRevenue, previousData?.netRevenue).label}
          </p>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">Top produtos</h2>
          {data.topProducts.length === 0 ? (
            <p className="mt-2 text-sm text-zinc-600">Sem vendas no período.</p>
          ) : (
            <ol className="mt-3 list-decimal space-y-2 pl-4 text-sm text-zinc-800 dark:text-zinc-200">
              {(showAllTopProducts ? data.topProducts : data.topProducts.slice(0, 5)).map((p) => (
                <li key={p.productId} className="pl-1">
                  <p className="text-base font-semibold leading-tight text-zinc-900 dark:text-zinc-100">
                    {p.name}
                  </p>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400">
                    {p.quantitySold} vendas
                  </p>
                </li>
              ))}
            </ol>
          )}
          {data.topProducts.length > 5 ? (
            <button
              type="button"
              className="mt-3 text-sm font-medium text-zinc-700 underline dark:text-zinc-300"
              onClick={() => setShowAllTopProducts((prev) => !prev)}
            >
              {showAllTopProducts ? "Ver menos" : "Ver mais"}
            </button>
          ) : null}
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">Top vendedoras</h2>
          {data.resellerRankingMonth.length === 0 ? (
            <p className="mt-2 text-sm text-zinc-600">Sem vendas no mês.</p>
          ) : (
            <ol className="mt-3 list-decimal space-y-2 pl-4 text-sm text-zinc-800 dark:text-zinc-200">
              {(showAllTopResellers
                ? data.resellerRankingMonth
                : data.resellerRankingMonth.slice(0, 5)
              ).map((r) => (
                <li key={r.resellerId} className="pl-1">
                  <p className="text-base font-semibold leading-tight text-zinc-900 dark:text-zinc-100">
                    {r.name}
                  </p>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400">
                    R$ {r.totalSales.toFixed(0)}
                  </p>
                </li>
              ))}
            </ol>
          )}
          {data.resellerRankingMonth.length > 5 ? (
            <button
              type="button"
              className="mt-3 text-sm font-medium text-zinc-700 underline dark:text-zinc-300"
              onClick={() => setShowAllTopResellers((prev) => !prev)}
            >
              {showAllTopResellers ? "Ver menos" : "Ver mais"}
            </button>
          ) : null}
        </div>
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
