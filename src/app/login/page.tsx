"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("reseller@appvendas.com");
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

    if (!response.ok) {
      setError("Credenciais inválidas.");
      return;
    }

    const user = await response.json();
    if (user.role === "ADMIN") router.push("/admin/products");
    else router.push("/reseller/catalog");
  }

  return (
    <div className="mx-auto w-full max-w-sm p-6">
      <h1 className="text-xl font-semibold">Entrar</h1>
      <p className="mt-1 text-sm text-zinc-600">
        Demo admin: admin@appvendas.com / admin123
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
