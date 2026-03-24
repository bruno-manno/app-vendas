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
    <section className="rounded border p-4">
      <h2 className="text-lg font-semibold">Resumo financeiro</h2>
      <div className="mt-2 space-y-1 text-sm">
        <p>Total em pedidos: R$ {money(totalOrders)}</p>
        <p>Total em pagamentos: R$ {money(totalPayments)}</p>
        <p className="font-semibold">Saldo em aberto: R$ {money(currentBalance)}</p>
      </div>
    </section>
  );
}
