"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { OrderStatus } from "@prisma/client";
import { BalanceSummary } from "@/components/BalanceSummary";
import { OrderStatusBadge } from "@/components/OrderStatusBadge";

type Balance = {
  totalOrders: number;
  totalPayments: number;
  currentBalance: number;
};

type PaymentRow = {
  id: string;
  amount: unknown;
  paidAt: string;
  note: string | null;
};

type ResellerOrder = {
  id: string;
  status: OrderStatus;
  totalAmount: number;
  createdAt: string;
  items: Array<{
    id: string;
    quantity: number;
    variant: {
      size: string;
      color: string;
      product: { name: string };
    };
  }>;
};

const RECENT_LIMIT = 5;

export default function ResellerBalancePage() {
  const [balance, setBalance] = useState<Balance | null>(null);
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [orders, setOrders] = useState<ResellerOrder[]>([]);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        const [balanceRes, paymentsRes, ordersRes] = await Promise.all([
          fetch("/api/reseller/balance"),
          fetch("/api/reseller/payments"),
          fetch("/api/reseller/orders"),
        ]);
        if (cancelled) return;

        if (balanceRes.ok) {
          const balanceData = (await balanceRes.json()) as Balance;
          if (
            balanceData &&
            typeof balanceData.totalOrders === "number" &&
            typeof balanceData.totalPayments === "number" &&
            typeof balanceData.currentBalance === "number"
          ) {
            setBalance(balanceData);
          } else {
            setBalance(null);
          }
        } else {
          setBalance(null);
        }

        if (paymentsRes.ok) {
          const paymentsData = await paymentsRes.json();
          setPayments(Array.isArray(paymentsData) ? paymentsData : []);
        } else {
          setPayments([]);
        }

        if (ordersRes.ok) {
          const ordersData = await ordersRes.json();
          setOrders(Array.isArray(ordersData) ? ordersData : []);
        } else {
          setOrders([]);
        }
      } catch {
        if (cancelled) return;
        setBalance(null);
        setPayments([]);
        setOrders([]);
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, []);

  const recentOrders = orders.slice(0, RECENT_LIMIT);

  return (
    <div className="mx-auto w-full max-w-3xl p-4">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-50">
          Painel da revendedora
        </h1>
        <Link
          className="text-sm font-medium text-zinc-700 underline underline-offset-2 dark:text-zinc-300"
          href="/reseller/catalog"
        >
          Catálogo
        </Link>
      </div>

      {balance ? (
        <BalanceSummary {...balance} />
      ) : (
        <p className="text-sm text-zinc-600">
          Não foi possível carregar o saldo. Faça login como revendedora.
        </p>
      )}

      <section className="mt-8 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
          Pedidos Recentes
        </h2>
        {recentOrders.length === 0 ? (
          <p className="mt-2 text-sm text-zinc-600">Nenhum pedido ainda.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {recentOrders.map((order) => (
              <li
                key={order.id}
                className="rounded-lg border border-zinc-100 p-3 dark:border-zinc-800"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
                    #{order.id.slice(0, 8)}
                  </p>
                  <OrderStatusBadge status={order.status} />
                </div>
                <p className="mt-2 text-sm text-zinc-700 dark:text-zinc-300">
                  Total: R$ {Number(order.totalAmount).toFixed(2)}
                </p>
                <p className="mt-1 text-xs text-zinc-500">
                  {new Date(order.createdAt).toLocaleString("pt-BR")}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-8 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
          Histórico de Pagamentos
        </h2>
        {payments.length === 0 ? (
          <p className="mt-2 text-sm text-zinc-600">Nenhum pagamento registrado.</p>
        ) : (
          <ul className="mt-4 space-y-2">
            {payments.map((p) => (
              <li
                key={p.id}
                className="rounded-lg border border-zinc-100 p-3 text-sm dark:border-zinc-800"
              >
                <div className="flex justify-between gap-2">
                  <span className="font-medium text-zinc-900 dark:text-zinc-100">
                    R$ {Number(p.amount).toFixed(2)}
                  </span>
                  <span className="text-zinc-600 dark:text-zinc-400">
                    {new Date(p.paidAt).toLocaleString("pt-BR")}
                  </span>
                </div>
                {p.note && <p className="mt-1 text-zinc-700 dark:text-zinc-300">{p.note}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
