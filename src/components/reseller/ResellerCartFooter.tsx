"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useResellerCartSummary } from "@/components/reseller/useResellerCartSummary";

function CartGlyph({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M9 8V6a3 3 0 0 1 6 0v2M5 8h14l-1.2 9.1a2 2 0 0 1-2 1.9H8.2a2 2 0 0 1-2-1.9L5 8Z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
    </svg>
  );
}

type Props = {
  /** No catálogo, com foco no campo nome: só ícone circular (mais espaço pro teclado). */
  compactCatalogChrome?: boolean;
};

export function ResellerCartFooter({ compactCatalogChrome = false }: Props) {
  const pathname = usePathname();
  const { lineCount, unitCount, subtotal } = useResellerCartSummary();

  if (lineCount === 0) {
    return null;
  }

  if (pathname === "/reseller/cart" || pathname?.startsWith("/reseller/checkout")) {
    return null;
  }

  const subtotalLabel = `R$ ${subtotal.toFixed(2)}`;
  const itemsLabel = unitCount === 1 ? "1 item" : `${unitCount} itens`;
  const ariaLabel = `Carrinho: ${itemsLabel}, total ${subtotalLabel}. Abrir carrinho.`;

  if (compactCatalogChrome && pathname === "/reseller/catalog") {
    const countBadge = unitCount > 99 ? "99+" : String(unitCount);
    return (
      <div className="pointer-events-none flex justify-center px-1 sm:px-0">
        <Link
          href="/reseller/cart"
          className="pointer-events-auto relative flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border border-zinc-200/90 bg-white/95 shadow-lg shadow-black/5 ring-1 ring-black/5 backdrop-blur-md transition hover:border-zinc-300 hover:shadow-xl active:scale-95 dark:border-zinc-700/90 dark:bg-zinc-900/95 dark:shadow-black/30 dark:ring-white/10 dark:hover:border-zinc-600"
          aria-label={ariaLabel}
        >
          <span className="pointer-events-none flex h-9 w-9 items-center justify-center rounded-full bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900">
            <CartGlyph className="pointer-events-none h-[18px] w-[18px]" />
          </span>
          <span className="pointer-events-none absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-emerald-600 px-1 text-[10px] font-bold leading-none text-white dark:bg-emerald-500">
            {countBadge}
          </span>
        </Link>
      </div>
    );
  }

  return (
    <div className="pointer-events-none flex justify-center px-1 sm:px-0">
      <Link
        href="/reseller/cart"
        className="pointer-events-auto flex max-w-sm cursor-pointer items-center gap-3 rounded-2xl border border-zinc-200/90 bg-white/95 px-3.5 py-2.5 shadow-lg shadow-black/5 ring-1 ring-black/5 backdrop-blur-md transition hover:border-zinc-300 hover:shadow-xl active:scale-[0.99] dark:border-zinc-700/90 dark:bg-zinc-900/95 dark:shadow-black/30 dark:ring-white/10 dark:hover:border-zinc-600"
        role="status"
        aria-label={ariaLabel}
      >
        <span className="pointer-events-none flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900">
          <CartGlyph className="pointer-events-none h-5 w-5" />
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
