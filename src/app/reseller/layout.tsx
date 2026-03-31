"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

const nav = [
  { href: "/reseller", label: "Dashboard" },
  { href: "/reseller/catalog", label: "Catálogo" },
  { href: "/reseller/cart", label: "Carrinho" },
  { href: "/reseller/orders", label: "Pedidos" },
  { href: "/reseller/profile", label: "Perfil / Configurações" },
  { href: "/reseller/logout", label: "Logout" },
];

export default function ResellerLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const [ordersAttention, setOrdersAttention] = useState(0);
  const pathname = usePathname();

  useEffect(() => {
    const run = async () => {
      const response = await fetch(`/api/reseller/orders/attention?t=${Date.now()}`, {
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

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 md:flex-row">
      <aside className="hidden w-full shrink-0 flex-wrap gap-2 rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-sm dark:border-zinc-800 dark:bg-zinc-950 md:flex md:w-52 md:flex-col md:gap-1">
        <p className="mb-1 hidden w-full text-xs font-semibold uppercase tracking-wide text-zinc-500 md:block">
          Revendedora
        </p>
        {nav.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="rounded-lg px-3 py-2 font-medium text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-900"
          >
            <span className="inline-flex items-center gap-2">
              {item.label}
              {item.href === "/reseller/orders" && ordersAttention > 0 ? (
                <span className="inline-flex h-2.5 w-2.5 rounded-full bg-red-500" aria-label="Pedidos com atenção" />
              ) : null}
            </span>
          </Link>
        ))}
      </aside>
      <main className="min-w-0 flex-1 pb-20 md:pb-0">{children}</main>
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-zinc-200 bg-white/95 px-2 py-2 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/95 md:hidden">
        <ul className="grid grid-cols-3 gap-1">
          {nav.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                className="block rounded-lg px-2 py-2.5 text-center text-sm font-medium text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-900"
              >
                <span className="inline-flex items-center justify-center gap-1">
                  {item.label}
                  {item.href === "/reseller/orders" && ordersAttention > 0 ? (
                    <span className="inline-flex h-2 w-2 rounded-full bg-red-500" aria-label="Pedidos com atenção" />
                  ) : null}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
