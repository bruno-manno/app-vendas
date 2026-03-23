"use client";

import { useEffect, useState } from "react";
import { BalanceSummary } from "@/components/BalanceSummary";

type Balance = {
  totalPurchased: number;
  totalPaid: number;
  outstandingBalance: number;
};

export default function ResellerBalancePage() {
  const [balance, setBalance] = useState<Balance | null>(null);

  useEffect(() => {
    fetch("/api/reseller/balance")
      .then((response) => response.json())
      .then((data) => setBalance(data));
  }, []);

  return (
    <div className="mx-auto w-full max-w-3xl p-4">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-semibold">My balance</h1>
        <a href="/reseller/catalog">Back to catalog</a>
      </div>
      {balance && <BalanceSummary {...balance} />}
    </div>
  );
}
