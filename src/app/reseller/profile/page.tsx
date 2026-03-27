"use client";

import { useEffect, useState } from "react";

type CurrentUser = {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "RESELLER";
};

export default function ResellerProfilePage() {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        const response = await fetch("/api/auth/me");
        if (!response.ok) {
          if (!cancelled) setError("Não foi possível carregar o perfil.");
          return;
        }
        const data = (await response.json()) as CurrentUser;
        if (!cancelled) setUser(data);
      } catch {
        if (!cancelled) setError("Não foi possível carregar o perfil.");
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, []);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  }

  return (
    <div className="mx-auto w-full max-w-2xl p-4">
      <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-50">Perfil</h1>
      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
        Gerencie seus dados de acesso.
      </p>

      <section className="mt-5 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
        {error ? (
          <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
        ) : !user ? (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">Carregando dados...</p>
        ) : (
          <div className="space-y-3 text-sm">
            <p className="text-zinc-700 dark:text-zinc-300">
              <span className="font-medium text-zinc-900 dark:text-zinc-100">Nome:</span> {user.name}
            </p>
            <p className="text-zinc-700 dark:text-zinc-300">
              <span className="font-medium text-zinc-900 dark:text-zinc-100">E-mail:</span>{" "}
              {user.email}
            </p>
            <button
              type="button"
              onClick={() => void logout()}
              className="mt-2 w-full rounded-lg border border-zinc-300 px-4 py-3 font-medium text-zinc-800 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-100 dark:hover:bg-zinc-900 sm:w-auto"
            >
              Sair
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
