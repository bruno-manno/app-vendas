"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Row = { name: string; resellerSlug: string };

export default function CatalogosPublicPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch("/api/public/catalog-index", { cache: "no-store" });
        const data = (await res.json()) as unknown;
        if (cancelled) return;
        if (!res.ok || !Array.isArray(data)) {
          setError("Não foi possível carregar os catálogos.");
          setRows([]);
          return;
        }
        setRows(data as Row[]);
        setError(null);
      } catch {
        if (!cancelled) {
          setError("Não foi possível carregar os catálogos.");
          setRows([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="min-h-full">
      <header className="sticky top-0 z-10 border-b border-zinc-200 bg-white/95 px-4 py-3 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/95">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3">
          <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">Catálogos</h1>
          <Link
            href="/login"
            className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-800 hover:bg-zinc-50 dark:border-zinc-600 dark:text-zinc-100 dark:hover:bg-zinc-900"
          >
            Entrar
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 py-6">
        {loading ? <p className="mt-6 text-sm text-zinc-500">Carregando…</p> : null}
        {error ? (
          <p className="mt-6 text-sm text-red-600 dark:text-red-400" role="alert">
            {error}
          </p>
        ) : null}

        {!loading && !error && rows.length === 0 ? (
          <p className="mt-6 text-sm text-zinc-600 dark:text-zinc-400">Nenhum catálogo público no momento.</p>
        ) : null}

        <ul className="mt-4 space-y-2">
          {rows.map((r) => (
            <li key={r.resellerSlug}>
              <Link
                href={`/catalog/r/${r.resellerSlug}`}
                className="block rounded-xl border border-zinc-200 bg-white p-4 font-medium text-zinc-900 shadow-sm transition hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50 dark:hover:border-zinc-700 dark:hover:bg-zinc-900"
              >
                {r.name}
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
