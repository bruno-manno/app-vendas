"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  loadSharedCatalogCart,
  SHARED_CATALOG_CART_CHANGED_EVENT,
} from "@/lib/sharedCatalogCartStorage";

type Props = { resellerSlug: string };

/** Ícone de sacola / bolsa (não carrinho de supermercado). */
function BagGlyph({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M9 11V9a3 3 0 0 1 6 0v2M6 11h12v9a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-9Z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M9 7a3 3 0 0 1 6 0"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function SharedCatalogCartDock({ resellerSlug }: Props) {
  const pathname = usePathname();
  const [lines, setLines] = useState(() => loadSharedCatalogCart(resellerSlug));

  const refresh = useCallback(() => {
    setLines(loadSharedCatalogCart(resellerSlug));
  }, [resellerSlug]);

  useEffect(() => {
    const onUpdate = () => refresh();
    window.addEventListener(SHARED_CATALOG_CART_CHANGED_EVENT, onUpdate);
    window.addEventListener("storage", onUpdate);
    return () => {
      window.removeEventListener(SHARED_CATALOG_CART_CHANGED_EVENT, onUpdate);
      window.removeEventListener("storage", onUpdate);
    };
  }, [refresh]);

  const unitCount = useMemo(() => lines.reduce((n, l) => n + l.quantity, 0), [lines]);
  const subtotal = useMemo(
    () => lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0),
    [lines],
  );

  const cartPath = `/catalog/r/${resellerSlug}/cart`;
  const onCartPage = pathname === cartPath;

  if (onCartPage || lines.length === 0) {
    return null;
  }

  const subtotalLabel = `R$ ${subtotal.toFixed(2)}`;
  const itemsLabel = unitCount === 1 ? "1 item" : `${unitCount} itens`;
  const ariaLabel = `Carrinho: ${itemsLabel}, total ${subtotalLabel}. Abrir carrinho.`;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom,0px))] z-40 flex justify-end px-4 sm:bottom-6 sm:px-6">
      <Link
        href={cartPath}
        className="pointer-events-auto flex max-w-sm cursor-pointer items-center gap-3 rounded-2xl border border-zinc-200/90 bg-white/95 px-3.5 py-2.5 shadow-lg shadow-black/5 ring-1 ring-black/5 backdrop-blur-md transition hover:border-zinc-300 hover:shadow-xl active:scale-[0.99] dark:border-zinc-700/90 dark:bg-zinc-900/95 dark:shadow-black/30 dark:ring-white/10 dark:hover:border-zinc-600"
        role="status"
        aria-label={ariaLabel}
      >
        <span className="pointer-events-none flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900">
          <BagGlyph className="pointer-events-none h-5 w-5" />
        </span>
        <span className="pointer-events-none min-w-0 flex-1 text-left">
          <span className="block text-[11px] font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
            Carrinho
          </span>
          <span className="block truncate text-sm font-semibold text-zinc-900 dark:text-zinc-50">
            {itemsLabel} · {subtotalLabel}
          </span>
        </span>
      </Link>
    </div>
  );
}
