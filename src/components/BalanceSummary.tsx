type Props = {
  totalOrders: number;
  totalPayments: number;
  currentBalance: number;
};

function money(value: unknown) {
  const n = Number(value);
  return (Number.isFinite(n) ? n : 0).toFixed(2);
}

export function BalanceSummary({ totalOrders, totalPayments, currentBalance }: Props) {
  return (
    <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
      <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">Saldo Atual</h2>
      <p className="mt-1 text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
        R$ {money(currentBalance)}
      </p>
      <div className="mt-4 space-y-2 border-t border-zinc-100 pt-4 text-sm text-zinc-700 dark:border-zinc-800 dark:text-zinc-300">
        <p className="flex justify-between gap-2">
          <span className="text-zinc-500 dark:text-zinc-400">Total em pedidos</span>
          <span className="font-medium">R$ {money(totalOrders)}</span>
        </p>
        <p className="flex justify-between gap-2">
          <span className="text-zinc-500 dark:text-zinc-400">Total em pagamentos</span>
          <span className="font-medium">R$ {money(totalPayments)}</span>
        </p>
      </div>
    </section>
  );
}
