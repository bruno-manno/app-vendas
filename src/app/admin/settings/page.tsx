"use client";

import { useEffect, useState } from "react";
import type { AdminDefaultHome } from "@prisma/client";

const options: { value: AdminDefaultHome; label: string }[] = [
  { value: "DASHBOARD", label: "Dashboard" },
  { value: "ORDERS", label: "Pedidos" },
  { value: "PRODUCTS", label: "Produtos" },
  { value: "RESELLERS", label: "Revendedores" },
];

export default function AdminSettingsPage() {
  const [value, setValue] = useState<AdminDefaultHome>("DASHBOARD");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const res = await fetch("/api/auth/me");
      if (!res.ok || cancelled) return;
      const data = (await res.json()) as { adminDefaultHome?: AdminDefaultHome | null };
      if (data.adminDefaultHome) setValue(data.adminDefaultHome);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function onSave() {
    setSaving(true);
    setMessage(null);
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ adminDefaultHome: value }),
    });
    const json = (await res.json()) as { error?: string };
    setSaving(false);
    if (!res.ok) {
      setMessage({ type: "err", text: json.error ?? "Não foi possível salvar." });
      return;
    }
    setMessage({ type: "ok", text: "Configurações salvas." });
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  }

  if (loading) {
    return <p className="text-sm text-zinc-600">Carregando…</p>;
  }

  return (
    <div className="mx-auto w-full max-w-lg p-4">
      <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-50">Configurações</h1>
      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
        Defina a tela inicial ao entrar como administradora.
      </p>

      {message && (
        <p
          className={`mt-3 text-sm ${message.type === "ok" ? "text-emerald-600" : "text-red-600"}`}
          role="status"
        >
          {message.text}
        </p>
      )}

      <section className="mt-6 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
        <h2 className="text-lg font-medium text-zinc-900 dark:text-zinc-50">Tela inicial padrão</h2>
        <div className="mt-4 space-y-2">
          {options.map((opt) => (
            <label key={opt.value} className="flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="radio"
                name="home"
                checked={value === opt.value}
                onChange={() => setValue(opt.value)}
              />
              {opt.label}
            </label>
          ))}
        </div>
        <button
          type="button"
          className="mt-4 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white dark:bg-zinc-100 dark:text-zinc-900"
          onClick={() => void onSave()}
          disabled={saving}
        >
          {saving ? "Salvando…" : "Salvar"}
        </button>
      </section>

      <div className="mt-6">
        <button
          type="button"
          onClick={() => void logout()}
          className="w-full rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700 hover:bg-red-100 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300 sm:w-auto"
        >
          Sair
        </button>
      </div>
    </div>
  );
}
