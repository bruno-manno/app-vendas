"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { AppMenuFab, type AppMenuNavItem } from "@/components/shell/AppMenuFab";
import { logoutViaApiAndRedirect } from "@/lib/auth/logoutClient";
import { resolveActiveNavHref } from "@/lib/navigation/activeNavHref";

const adminNav: AppMenuNavItem[] = [
  { href: "/admin/dashboard", label: "Painel" },
  { href: "/admin/orders", label: "Pedidos" },
  { href: "/admin/products", label: "Produtos" },
  { href: "/admin/resellers", label: "Revendedores" },
  { href: "/admin/payments", label: "Pagamentos" },
  { href: "/admin/settings", label: "Configurações" },
];

export default function AdminLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const [ordersAttention, setOrdersAttention] = useState(0);
  const pathname = usePathname();

  useEffect(() => {
    const run = async () => {
      const response = await fetch(`/api/admin/orders/attention?t=${Date.now()}`, {
        cache: "no-store",
      });
      const payload = (await response.json().catch(() => ({}))) as { count?: number };
      if (response.ok) {
        setOrdersAttention(Number(payload.count ?? 0));
      }
    };
    void run();
    const intervalId = window.setInterval(() => {
      void run();
    }, 15000);
    const onFocus = () => void run();
    const onVisibility = () => {
      if (document.visibilityState === "visible") void run();
    };
    const onManualRefresh = () => void run();
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("orders-attention-refresh", onManualRefresh);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("orders-attention-refresh", onManualRefresh);
    };
  }, [pathname]);

  const menuItems: AppMenuNavItem[] = adminNav.map((item) =>
    item.href === "/admin/orders"
      ? { ...item, attention: ordersAttention > 0 }
      : item,
  );

  const activeNavHref = resolveActiveNavHref(
    pathname ?? "",
    adminNav.map((i) => i.href),
  );

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 md:flex-row md:items-start">
      <aside className="hidden w-full shrink-0 flex-wrap gap-2 rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-sm dark:border-zinc-800 dark:bg-zinc-950 md:flex md:w-52 md:flex-col md:gap-1 md:sticky md:top-6 md:z-10 md:max-h-[calc(100vh-3rem)] md:overflow-y-auto md:self-start">
        <p className="mb-1 hidden w-full text-xs font-semibold uppercase tracking-wide text-zinc-500 md:block">
          Administração
        </p>
        {adminNav.map((item) => {
          const active = item.href === activeNavHref;
          return (
          <Link
            key={item.href}
            href={item.href}
            className={`rounded-lg px-3 py-2 font-medium ${
              active
                ? "bg-zinc-100 text-zinc-900 dark:bg-zinc-900 dark:text-zinc-50"
                : "text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-900"
            }`}
          >
            <span className="inline-flex items-center gap-2">
              {item.label}
              {item.href === "/admin/orders" && ordersAttention > 0 ? (
                <span className="inline-flex h-2.5 w-2.5 rounded-full bg-red-500" aria-label="Pedidos com atenção" />
              ) : null}
            </span>
          </Link>
          );
        })}
        <button
          type="button"
          className="mt-2 w-full rounded-lg border border-red-200 bg-red-50/80 px-3 py-2 text-left text-sm font-medium text-red-700 hover:bg-red-100 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300 dark:hover:bg-red-950/50"
          onClick={() => void logoutViaApiAndRedirect()}
        >
          Sair
        </button>
      </aside>
      <main className="min-w-0 flex-1 pb-24 md:pb-0">{children}</main>
      <AppMenuFab
        key={pathname}
        sectionLabel="Administração"
        items={menuItems}
        onLogout={() => void logoutViaApiAndRedirect()}
      />
    </div>
  );
}
