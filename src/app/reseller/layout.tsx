"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { ResellerCartFooter } from "@/components/reseller/ResellerCartFooter";
import {
  ResellerMobileChromeProvider,
  useResellerMobileChrome,
} from "@/components/reseller/ResellerMobileChromeContext";
import { useResellerCartSummary } from "@/components/reseller/useResellerCartSummary";
import { AppMenuFab, type AppMenuNavItem } from "@/components/shell/AppMenuFab";
import { logoutViaApiAndRedirect } from "@/lib/auth/logoutClient";
import { resolveActiveNavHref } from "@/lib/navigation/activeNavHref";

const resellerNav: AppMenuNavItem[] = [
  { href: "/reseller", label: "Painel" },
  { href: "/reseller/catalog", label: "Catálogo" },
  { href: "/reseller/cart", label: "Carrinho" },
  { href: "/reseller/orders", label: "Pedidos" },
  { href: "/reseller/profile", label: "Configurações" },
];

function ResellerLayoutShell({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const [ordersAttention, setOrdersAttention] = useState(0);
  const pathname = usePathname();
  const { lineCount: cartLines } = useResellerCartSummary();
  const { catalogNameSearchFocused, setCatalogNameSearchFocused } = useResellerMobileChrome();
  const hasCartItems = cartLines > 0;
  const hideCartDock =
    pathname === "/reseller/cart" || pathname?.startsWith("/reseller/checkout");
  const showCartDock = hasCartItems && !hideCartDock;

  const compactCatalogChrome =
    catalogNameSearchFocused && pathname === "/reseller/catalog";

  useEffect(() => {
    if (pathname !== "/reseller/catalog") {
      setCatalogNameSearchFocused(false);
    }
  }, [pathname, setCatalogNameSearchFocused]);

  let mainPaddingClass: string;
  if (compactCatalogChrome) {
    if (showCartDock) {
      mainPaddingClass =
        "min-w-0 flex-1 pb-[calc(4.5rem+0.75rem+env(safe-area-inset-bottom,0px))] md:pb-[calc(3.75rem+0.75rem+env(safe-area-inset-bottom,0px))]";
    } else {
      mainPaddingClass =
        "min-w-0 flex-1 pb-[calc(2.25rem+0.75rem+env(safe-area-inset-bottom,0px))] md:pb-0";
    }
  } else if (showCartDock) {
    mainPaddingClass =
      "min-w-0 flex-1 pb-[calc(6rem+0.75rem+env(safe-area-inset-bottom,0px))] md:pb-[calc(4.75rem+0.75rem+env(safe-area-inset-bottom,0px))]";
  } else {
    mainPaddingClass =
      "min-w-0 flex-1 pb-[calc(4.25rem+0.75rem+env(safe-area-inset-bottom,0px))] md:pb-0";
  }

  useEffect(() => {
    const run = async () => {
      try {
        const response = await fetch(`/api/reseller/orders/attention?t=${Date.now()}`, {
          cache: "no-store",
        });
        const payload = (await response.json().catch(() => ({}))) as { count?: number };
        if (response.ok) {
          setOrdersAttention(Number(payload.count ?? 0));
        }
      } catch {
        /* rede / abort — ignora */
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

  const menuItems: AppMenuNavItem[] = resellerNav.map((item) =>
    item.href === "/reseller/orders"
      ? { ...item, attention: ordersAttention > 0 }
      : item,
  );

  const activeNavHref = resolveActiveNavHref(
    pathname ?? "",
    resellerNav.map((i) => i.href),
  );

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 md:flex-row md:items-start">
      <aside className="hidden w-full shrink-0 flex-wrap gap-2 rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-sm dark:border-zinc-800 dark:bg-zinc-950 md:flex md:w-52 md:flex-col md:gap-1 md:sticky md:top-6 md:z-10 md:max-h-[calc(100vh-3rem)] md:overflow-y-auto md:self-start">
        <p className="mb-1 hidden w-full text-xs font-semibold uppercase tracking-wide text-zinc-500 md:block">
          Revendedora
        </p>
        {resellerNav.map((item) => {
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
              {item.href === "/reseller/orders" && ordersAttention > 0 ? (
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
      <main className={mainPaddingClass}>
        {children}
      </main>
      <div className="pointer-events-none fixed inset-x-0 bottom-[max(0.75rem,env(safe-area-inset-bottom,0px))] z-40 flex justify-center px-2 sm:px-3">
        <ResellerCartFooter compactCatalogChrome={compactCatalogChrome} />
      </div>
      <AppMenuFab
        key={pathname}
        sectionLabel="Revendedora"
        items={menuItems}
        hidden={compactCatalogChrome}
        onLogout={() => void logoutViaApiAndRedirect()}
      />
    </div>
  );
}

export default function ResellerLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <ResellerMobileChromeProvider>
      <ResellerLayoutShell>{children}</ResellerLayoutShell>
    </ResellerMobileChromeProvider>
  );
}
