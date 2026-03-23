type Props = {
  totalPurchased: number;
  totalPaid: number;
  outstandingBalance: number;
};

export function BalanceSummary({ totalPurchased, totalPaid, outstandingBalance }: Props) {
  return (
    <section className="rounded border p-4">
      <h2 className="text-lg font-semibold">Balance summary</h2>
      <div className="mt-2 space-y-1 text-sm">
        <p>Total purchased: R$ {totalPurchased.toFixed(2)}</p>
        <p>Total paid: R$ {totalPaid.toFixed(2)}</p>
        <p className="font-semibold">Outstanding: R$ {outstandingBalance.toFixed(2)}</p>
      </div>
    </section>
  );
}
