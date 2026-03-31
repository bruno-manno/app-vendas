"use client";

import { useEffect, useState } from "react";

type Reseller = {
  id: string;
  name: string;
  email: string;
};

export default function AdminResellersPage() {
  const [resellers, setResellers] = useState<Reseller[]>([]);
  const [error, setError] = useState<string | null>(null);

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
        Lista de revendedoras cadastradas na loja.
      </p>
      <ul className="mt-6 space-y-2">
        {resellers.map((r) => (
          <li
            key={r.id}
            className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950"
          >
            <p className="font-medium text-zinc-900 dark:text-zinc-50">{r.name}</p>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">{r.email}</p>
          </li>
        ))}
      </ul>
      {resellers.length === 0 && <p className="mt-4 text-sm text-zinc-500">Nenhuma revendedora.</p>}
    </div>
  );
}
