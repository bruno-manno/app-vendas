"use client";

import { useCallback, useEffect, useState } from "react";

type Row = {
  id: string;
  totalAmount: unknown;
  paidAt: string | null;
  reseller: { id: string; name: string; email: string };
};

export default function AdminPaymentsPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [resellerId, setResellerId] = useState("");

  const load = useCallback(async () => {
    const params = new URLSearchParams();
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    if (resellerId.trim()) params.set("resellerId", resellerId.trim());
    const res = await fetch(`/api/admin/stripe-payments?${params.toString()}`);
    const data: unknown = await res.json();
    setRows(Array.isArray(data) ? data : []);
  }, [from, to, resellerId]);

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, [load]);

  return (
    <div className="mx-auto w-full max-w-5xl p-4">
      <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-50">Pagamentos (Stripe)</h1>
      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
        Pagamentos confirmados via checkout. Filtre por período ou revendedora.
      </p>

      <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-xl border border-zinc-200 bg-white p-2.5 dark:border-zinc-800 dark:bg-zinc-950">
        <div>
          <label className="block text-[10px] font-medium uppercase tracking-wide text-zinc-500">De</label>
          <input
            type="date"
            className="mt-0.5 w-full rounded-md border px-1.5 py-1 text-[11px]"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </div>
        <div>
          <label className="block text-[10px] font-medium uppercase tracking-wide text-zinc-500">Até</label>
          <input
            type="date"
            className="mt-0.5 w-full rounded-md border px-1.5 py-1 text-[11px]"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </div>
        <div className="col-span-2">
          <label className="block text-[10px] font-medium uppercase tracking-wide text-zinc-500">
            ID vendedora (opcional)
          </label>
          <input
            className="mt-0.5 w-full rounded-md border px-1.5 py-1 text-[11px]"
            value={resellerId}
            onChange={(e) => setResellerId(e.target.value)}
            placeholder="Cole o ID"
          />
        </div>
      </div>
      <button
        type="button"
        className="mt-2 rounded-md bg-zinc-900 px-2.5 py-1.5 text-xs text-white dark:bg-zinc-100 dark:text-zinc-900"
        onClick={() => void load()}
      >
        Aplicar filtros
      </button>

      <div className="mt-6 overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead>
            <tr className="border-b text-zinc-600 dark:text-zinc-400">
              <th className="py-2 pr-2">Pedido</th>
              <th className="py-2 pr-2">Revendedora</th>
              <th className="py-2 pr-2">Valor</th>
              <th className="py-2 pr-2">Data</th>
              <th className="py-2">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-b border-zinc-100 dark:border-zinc-800">
                <td className="py-2 pr-2 font-mono text-xs">{r.id.slice(0, 12)}…</td>
                <td className="py-2 pr-2">{r.reseller.name}</td>
                <td className="py-2 pr-2">R$ {Number(r.totalAmount).toFixed(2)}</td>
                <td className="py-2 pr-2">
                  {r.paidAt ? new Date(r.paidAt).toLocaleString("pt-BR") : "—"}
                </td>
                <td className="py-2">Pago</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length === 0 && (
        <p className="mt-4 text-sm text-zinc-500">Nenhum pagamento encontrado.</p>
      )}
    </div>
  );
}
