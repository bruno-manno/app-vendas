"use client";

import { useEffect, useState } from "react";
import { BalanceSummary } from "@/components/BalanceSummary";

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

export default function ResellerBalancePage() {
  const [balance, setBalance] = useState<Balance | null>(null);
  const [payments, setPayments] = useState<PaymentRow[]>([]);

  useEffect(() => {
    void Promise.all([
      fetch("/api/reseller/balance").then((r) => r.json()),
      fetch("/api/reseller/payments").then((r) => r.json()),
    ]).then(([balanceData, paymentsData]) => {
      setBalance(balanceData);
      setPayments(Array.isArray(paymentsData) ? paymentsData : []);
    });
  }, []);

  return (
    <div className="mx-auto w-full max-w-3xl p-4">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-semibold">Meu saldo</h1>
        <a className="text-sm underline" href="/reseller/catalog">
          Voltar ao catálogo
        </a>
      </div>
      {balance && <BalanceSummary {...balance} />}

      <section className="mt-6 rounded border p-4">
        <h2 className="text-lg font-semibold">Histórico de pagamentos</h2>
        {payments.length === 0 ? (
          <p className="mt-2 text-sm text-zinc-600">Nenhum pagamento registrado.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {payments.map((p) => (
              <li key={p.id} className="rounded border p-3 text-sm">
                <div className="flex justify-between gap-2">
                  <span className="font-medium">
                    R$ {Number(p.amount).toFixed(2)}
                  </span>
                  <span className="text-zinc-600">
                    {new Date(p.paidAt).toLocaleString("pt-BR")}
                  </span>
                </div>
                {p.note && <p className="mt-1 text-zinc-700">{p.note}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
