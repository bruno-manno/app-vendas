"use client";

import { useEffect, useState } from "react";

type DashboardData = {
  ordersInMonth: number;
  commissionInMonth: number;
  pendingCount: number;
};

function Card({ title, value }: { title: string; value: string }) {
  return (
    <article className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
      <h2 className="text-sm text-zinc-500">{title}</h2>
      <p className="mt-2 text-2xl font-semibold text-zinc-900 dark:text-zinc-100">{value}</p>
    </article>
  );
}

export default function ResellerDashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const run = async () => {
      setLoading(true);
      try {
        const response = await fetch("/api/reseller/dashboard");
        const payload = (await response.json()) as DashboardData;
        if (!response.ok) throw new Error();
        setData(payload);
      } catch {
        setError("Erro ao carregar dados do dashboard");
      } finally {
        setLoading(false);
      }
    };
    void run();
  }, []);

  return (
    <div className="mx-auto w-full max-w-4xl p-4">
      <h1 className="text-xl font-semibold">Dashboard</h1>
      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">Resumo do mês atual</p>
      {loading ? <p className="mt-4 text-sm">Carregando dados...</p> : null}
      {error ? <p className="mt-4 text-sm text-red-600">{error}</p> : null}
      {data ? (
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <Card title="Pedidos no mês" value={`${data.ordersInMonth} pedidos`} />
          <Card title="Cachê no mês" value={`R$ ${data.commissionInMonth.toFixed(2)}`} />
          <Card title="Pedidos em andamento" value={`${data.pendingCount}`} />
        </div>
      ) : null}
    </div>
  );
}
