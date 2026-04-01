"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { AdminDefaultHome } from "@prisma/client";
import { adminHomePath } from "@/lib/adminPaths";

function safeInternalPath(raw: string | null) {
  if (!raw || !raw.startsWith("/")) return null;
  if (raw.startsWith("//") || raw.includes("://")) return null;
  return raw;
}

/** Só em `next dev`: credenciais do seed (`prisma/seed.ts`) para testes; build de produção fica vazio. */
function devLoginPrefill(): { email: string; password: string } {
  if (process.env.NODE_ENV !== "development") {
    return { email: "", password: "" };
  }
  return {
    email: process.env.NEXT_PUBLIC_DEV_LOGIN_EMAIL ?? "admin@example.com",
    password: process.env.NEXT_PUBLIC_DEV_LOGIN_PASSWORD ?? "admin123",
  };
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initial = devLoginPrefill();
  const [email, setEmail] = useState(initial.email);
  const [password, setPassword] = useState(initial.password);
  const [error, setError] = useState("");

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    const data = (await response.json()) as {
      error?: string;
      role?: string;
      adminDefaultHome?: AdminDefaultHome;
    };

    if (!response.ok) {
      setError(
        typeof data.error === "string"
          ? data.error
          : response.status === 401
            ? "Credenciais inválidas."
            : "Não foi possível entrar. Tente novamente.",
      );
      return;
    }

    const next = safeInternalPath(searchParams.get("next"));

    if (data.role === "ADMIN") {
      if (next?.startsWith("/admin")) {
        router.push(next);
        return;
      }
      const home = data.adminDefaultHome ?? "DASHBOARD";
      router.push(adminHomePath(home));
      return;
    }

    if (next?.startsWith("/reseller")) {
      router.push(next);
      return;
    }
    router.push("/reseller");
  }

  return (
    <div className="mx-auto flex min-h-[80vh] w-full max-w-md flex-col justify-center px-4 py-10">
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
        <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-50">Entrar</h1>
        <form className="mt-5 space-y-3" onSubmit={onSubmit} autoComplete="on">
          <div>
            <label htmlFor="login-email" className="sr-only">
              E-mail
            </label>
            <input
              id="login-email"
              name="email"
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-sm dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="E-mail"
              autoComplete="username"
              inputMode="email"
              type="email"
            />
          </div>
          <div>
            <label htmlFor="login-password" className="sr-only">
              Senha
            </label>
            <input
              id="login-password"
              name="password"
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-sm dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              type="password"
              placeholder="Senha"
              autoComplete="current-password"
            />
          </div>
          {error ? <p className="text-sm text-red-600 dark:text-red-400">{error}</p> : null}
          <button
            className="w-full rounded-lg bg-zinc-900 py-2.5 text-sm font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900"
            type="submit"
          >
            Entrar
          </button>
        </form>
      </div>

      <div className="mt-4">
        <Link
          href="/catalogos"
          className="flex w-full items-center justify-center rounded-2xl border border-zinc-200 bg-white py-3 text-sm font-medium text-zinc-800 shadow-sm transition hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 dark:hover:border-zinc-700 dark:hover:bg-zinc-900"
        >
          Ver catálogos sem entrar
        </Link>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={<div className="mx-auto w-full max-w-md p-6 text-sm text-zinc-600">Carregando…</div>}
    >
      <LoginForm />
    </Suspense>
  );
}
