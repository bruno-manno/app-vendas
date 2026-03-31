"use client";

export function AdminLogoutButton() {
  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  }

  return (
    <button
      type="button"
      className="w-full rounded-lg px-3 py-2 text-left font-medium text-red-700 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-950/40"
      onClick={() => void logout()}
    >
      Sair
    </button>
  );
}
