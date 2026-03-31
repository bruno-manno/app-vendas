import type { ReactNode } from "react";
import Link from "next/link";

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
            {item.label}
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
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
