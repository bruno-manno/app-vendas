"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { AdminDefaultHome } from "@prisma/client";
import { adminHomePath } from "@/lib/adminPaths";

function safeInternalPath(raw: string | null) {
  if (!raw || !raw.startsWith("/")) return null;
  if (raw.startsWith("//") || raw.includes("://")) return null;
  return raw;
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("reseller@example.com");
  const [password, setPassword] = useState("reseller123");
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
    } else {
      if (next?.startsWith("/reseller")) {
        router.push(next);
        return;
      }
      router.push("/reseller/catalog");
    }
  }

  return (
    <div className="mx-auto w-full max-w-sm p-6">
      <h1 className="text-xl font-semibold">Entrar</h1>
      <p className="mt-1 text-sm text-zinc-600">
        Demo admin: admin@example.com / admin123 — revendedora: reseller@example.com / reseller123
      </p>
      <form className="mt-4 space-y-3" onSubmit={onSubmit}>
        <input
          className="w-full rounded border p-2"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="E-mail"
        />
        <input
          className="w-full rounded border p-2"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          type="password"
          placeholder="Senha"
        />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button className="w-full rounded bg-black p-2 text-white" type="submit">
          Acessar
        </button>
      </form>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="mx-auto w-full max-w-sm p-6 text-sm text-zinc-600">Carregando...</div>}>
      <LoginForm />
    </Suspense>
  );
}
