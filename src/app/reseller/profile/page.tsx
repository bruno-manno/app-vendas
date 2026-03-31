"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

type CurrentUser = {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "RESELLER";
  resellerSlug?: string;
  profileImageUrl?: string;
  shareMessage?: string;
  twoFactorEnabled?: boolean;
};

export default function ResellerProfilePage() {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [resellerSlug, setResellerSlug] = useState("");
  const [shareMessage, setShareMessage] = useState("");
  const [profileImageUrl, setProfileImageUrl] = useState("");
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);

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
        if (!cancelled) {
          setUser(data);
          setEmail(data.email);
          setResellerSlug(data.resellerSlug ?? "");
          setShareMessage(
            data.shareMessage ?? "Olá! Veja os produtos disponíveis no meu catálogo: {link}",
          );
          setProfileImageUrl(data.profileImageUrl ?? "");
          setTwoFactorEnabled(Boolean(data.twoFactorEnabled));
        }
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

  async function uploadProfileImage(file: File) {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("entityId", user?.id ?? "profile");
    const response = await fetch("/api/reseller/upload-image", { method: "POST", body: formData });
    const data = (await response.json()) as { imageUrl?: string; message?: string };
    if (!response.ok || !data.imageUrl) throw new Error(data.message ?? "Upload falhou");
    setProfileImageUrl(data.imageUrl);
  }

  async function saveProfile() {
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const response = await fetch("/api/reseller/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password: password || undefined,
          resellerSlug,
          shareMessage,
          profileImageUrl,
          twoFactorEnabled,
        }),
      });
      const data = (await response.json()) as CurrentUser & { message?: string };
      if (!response.ok) {
        setError(data.message ?? "Não foi possível salvar.");
        return;
      }
      setUser(data);
      setPassword("");
      setSuccess("Perfil atualizado com sucesso.");
    } catch {
      setError("Não foi possível salvar.");
    } finally {
      setSaving(false);
    }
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
            <p className="text-zinc-700 dark:text-zinc-300"><span className="font-medium text-zinc-900 dark:text-zinc-100">Nome:</span> {user.name}</p>
            {success ? <p className="text-sm text-emerald-700">{success}</p> : null}
            {profileImageUrl ? (
              <Image
                src={profileImageUrl}
                alt="Perfil"
                width={80}
                height={80}
                className="h-20 w-20 rounded-full object-cover"
              />
            ) : null}
            <input type="file" accept="image/*" onChange={(e) => { const file = e.target.files?.[0]; if (file) void uploadProfileImage(file); }} />
            <label className="block">
              <span className="mb-1 block font-medium">E-mail</span>
              <input className="w-full rounded-lg border p-2.5" value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <label className="block">
              <span className="mb-1 block font-medium">Senha (opcional)</span>
              <input type="password" className="w-full rounded-lg border p-2.5" value={password} onChange={(e) => setPassword(e.target.value)} />
            </label>
            <label className="block">
              <span className="mb-1 block font-medium">Slug de compartilhamento</span>
              <input className="w-full rounded-lg border p-2.5" value={resellerSlug} onChange={(e) => setResellerSlug(e.target.value)} />
            </label>
            <label className="block">
              <span className="mb-1 block font-medium">Mensagem de compartilhamento (máx. 300)</span>
              <textarea className="w-full rounded-lg border p-2.5" maxLength={300} value={shareMessage} onChange={(e) => setShareMessage(e.target.value)} />
            </label>
            <label className="inline-flex items-center gap-2">
              <input type="checkbox" checked={twoFactorEnabled} onChange={(e) => setTwoFactorEnabled(e.target.checked)} />
              Ativar 2FA (placeholder)
            </label>
            <button
              type="button"
              disabled={saving}
              onClick={() => void saveProfile()}
              className="mt-2 w-full rounded-lg bg-zinc-900 px-4 py-3 font-semibold text-white disabled:opacity-60 sm:w-auto"
            >
              {saving ? "Salvando..." : "Salvar alterações"}
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              className="mt-2 w-full rounded-lg border border-red-300 bg-red-50 px-4 py-3 font-medium text-red-700 hover:bg-red-100 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300 sm:w-auto"
            >
              Sair
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
