type Props = {
  totalOrders: number;
  totalPayments: number;
  currentBalance: number;
};

export function BalanceSummary({ totalOrders, totalPayments, currentBalance }: Props) {
  return (
    <section className="rounded border p-4">
      <h2 className="text-lg font-semibold">Resumo financeiro</h2>
      <div className="mt-2 space-y-1 text-sm">
        <p>Total em pedidos: R$ {totalOrders.toFixed(2)}</p>
        <p>Total em pagamentos: R$ {totalPayments.toFixed(2)}</p>
        <p className="font-semibold">Saldo em aberto: R$ {currentBalance.toFixed(2)}</p>
      </div>
    </section>
  );
}
