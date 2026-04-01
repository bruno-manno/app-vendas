"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useId, useState } from "react";
import { resolveActiveNavHref } from "@/lib/navigation/activeNavHref";

export type AppMenuNavItem = {
  href: string;
  label: string;
  /** Indicador (ex.: pedidos com atenção). */
  attention?: boolean;
};

type Props = {
  items: AppMenuNavItem[];
  /** Título no topo do painel (ex.: Administração / Revendedora). */
  sectionLabel: string;
  /** Esconder o botão (ex.: teclado aberto no filtro nome do catálogo). */
  hidden?: boolean;
  /** Sair da conta (final do menu móvel). */
  onLogout?: () => void | Promise<void>;
};

function MenuIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M5 7h14M5 12h14M5 17h14"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

function CloseIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M6 6l12 12M18 6L6 18"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function AppMenuFab({ items, sectionLabel, hidden = false, onLogout }: Props) {
  const pathname = usePathname();
  const activeHref = resolveActiveNavHref(pathname ?? "", items.map((i) => i.href));
  const [open, setOpen] = useState(false);
  const panelId = useId();

  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, close]);

  if (hidden) {
    return null;
  }

  return (
    <>
      <div
        className="pointer-events-none fixed left-2 z-50 md:hidden"
        style={{ bottom: "max(0.75rem, env(safe-area-inset-bottom, 0px))" }}
      >
        <button
          type="button"
          className="pointer-events-auto flex h-12 w-12 items-center justify-center rounded-full border border-zinc-200/90 bg-white/95 text-zinc-800 shadow-lg shadow-black/10 ring-1 ring-black/5 backdrop-blur-md transition hover:border-zinc-300 hover:shadow-xl active:scale-95 dark:border-zinc-700/90 dark:bg-zinc-900/95 dark:text-zinc-100 dark:shadow-black/30 dark:ring-white/10 dark:hover:border-zinc-600"
          aria-expanded={open}
          aria-controls={panelId}
          aria-haspopup="dialog"
          aria-label={open ? "Fechar menu" : "Abrir menu"}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <CloseIcon className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
        </button>
      </div>

      {open ? (
        <div className="fixed inset-0 z-[55] md:hidden" role="presentation">
          <button
            type="button"
            className="absolute inset-0 bg-black/40 backdrop-blur-[1px]"
            aria-label="Fechar menu"
            onClick={close}
          />
          <nav
            id={panelId}
            className="absolute bottom-[calc(3.75rem+env(safe-area-inset-bottom,0px)+0.75rem)] left-2 flex max-h-[min(70vh,420px)] w-[min(calc(100vw-1rem),280px)] flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white py-2 shadow-2xl dark:border-zinc-700 dark:bg-zinc-950"
            role="dialog"
            aria-label={`Menu ${sectionLabel}`}
          >
            <p className="border-b border-zinc-100 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
              {sectionLabel}
            </p>
            <ul className="overflow-y-auto py-1">
              {items.map((item) => {
                const active = item.href === activeHref;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={`flex items-center gap-2 px-4 py-3 text-sm font-medium transition ${
                        active
                          ? "bg-zinc-100 text-zinc-900 dark:bg-zinc-900 dark:text-zinc-50"
                          : "text-zinc-700 hover:bg-zinc-50 dark:text-zinc-300 dark:hover:bg-zinc-900"
                      }`}
                      onClick={close}
                    >
                      {item.label}
                      {item.attention ? (
                        <span
                          className="inline-flex h-2 w-2 shrink-0 rounded-full bg-red-500"
                          aria-hidden
                        />
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
            {onLogout ? (
              <button
                type="button"
                className="border-t border-zinc-100 px-4 py-3 text-left text-sm font-medium text-red-700 hover:bg-red-50 dark:border-zinc-800 dark:text-red-300 dark:hover:bg-red-950/40"
                onClick={() => {
                  close();
                  void onLogout();
                }}
              >
                Sair
              </button>
            ) : null}
            <button
              type="button"
              className="border-t border-zinc-100 px-4 py-2.5 text-left text-sm text-zinc-500 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900"
              onClick={close}
            >
              Fechar
            </button>
          </nav>
        </div>
      ) : null}
    </>
  );
}
