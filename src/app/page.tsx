import Link from "next/link";

export default function Home() {
  return (
    <div className="mx-auto w-full max-w-xl p-6">
      <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">App Vendas — POC</h1>
      <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
        Plataforma de revenda de roupas para administradora e revendedoras.
      </p>

      <div className="mt-6 grid gap-3">
        <Link
          className="rounded-xl border border-zinc-200 bg-white p-4 font-medium shadow-sm transition hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950 dark:hover:bg-zinc-900"
          href="/login"
        >
          Entrar
        </Link>
        <Link
          className="rounded-xl border border-zinc-200 bg-white p-4 font-medium shadow-sm transition hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950 dark:hover:bg-zinc-900"
          href="/reseller/catalog"
        >
          Área da revendedora — Catálogo
        </Link>
        <Link
          className="rounded-xl border border-zinc-200 bg-white p-4 font-medium shadow-sm transition hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950 dark:hover:bg-zinc-900"
          href="/admin/dashboard"
        >
          Área administrativa — Painel
        </Link>
      </div>
    </div>
  );
}
