"use client";

import { useEffect, useState } from "react";

type Reseller = {
  id: string;
  name: string;
  email: string;
  resellerSlug?: string | null;
  salesCount: number;
  commissionTotal: number;
  stripeCode?: string | null;
};

function catalogAbsoluteUrl(slug: string) {
  return `${window.location.origin}/catalog/r/${slug}`;
}

export default function AdminResellersPage() {
  const [resellers, setResellers] = useState<Reseller[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const res = await fetch("/api/admin/resellers");
      const data: unknown = await res.json();
      if (cancelled) return;
      if (!res.ok) {
        setError("Não foi possível carregar as revendedoras.");
        return;
      }
      setResellers(Array.isArray(data) ? data : []);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) {
    return <p className="text-sm text-red-600">{error}</p>;
  }

  return (
    <div className="mx-auto w-full max-w-3xl p-4">
      <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-50">Revendedoras</h1>
      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
        Lista com vendas, comissão total e link do catálogo de cada vendedora.
      </p>
      <ul className="mt-6 space-y-2">
        {resellers.map((r) => (
          <li
            key={r.id}
            className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-medium text-zinc-900 dark:text-zinc-50">{r.name}</p>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">{r.email}</p>
              </div>
              {r.resellerSlug ? (
                <button
                  type="button"
                  className="rounded border border-zinc-300 px-2 py-1 text-xs text-zinc-800 hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-600 dark:text-zinc-200 dark:hover:bg-zinc-900"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(catalogAbsoluteUrl(r.resellerSlug!));
                      setCopiedId(r.id);
                      window.setTimeout(() => setCopiedId(null), 2000);
                    } catch {
                      setCopiedId(null);
                    }
                  }}
                >
                  {copiedId === r.id ? "Link copiado!" : "Copiar link do catálogo"}
                </button>
              ) : null}
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
              <div className="rounded border border-zinc-200 p-2 dark:border-zinc-800">
                <p className="text-zinc-500">Vendas (geral)</p>
                <p className="mt-1 font-semibold text-zinc-900 dark:text-zinc-50">{r.salesCount}</p>
              </div>
              <div className="rounded border border-zinc-200 p-2 dark:border-zinc-800">
                <p className="text-zinc-500">Comissão (geral)</p>
                <p className="mt-1 font-semibold text-zinc-900 dark:text-zinc-50">
                  R$ {Number(r.commissionTotal ?? 0).toFixed(2)}
                </p>
              </div>
              <div className="col-span-2 rounded border border-zinc-200 p-2 dark:border-zinc-800">
                <p className="text-zinc-500">Codigo Stripe</p>
                <p className="mt-1 font-mono text-[11px] text-zinc-800 dark:text-zinc-200">
                  {r.stripeCode ?? "Nao identificado"}
                </p>
              </div>
            </div>
          </li>
        ))}
      </ul>
      {resellers.length === 0 && <p className="mt-4 text-sm text-zinc-500">Nenhuma revendedora.</p>}
    </div>
  );
}
