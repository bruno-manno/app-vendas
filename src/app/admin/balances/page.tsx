"use client";

import { useEffect, useState } from "react";
import { BalanceSummary } from "@/components/BalanceSummary";

type Reseller = {
  id: string;
  name: string;
  email: string;
};

type Balance = {
  totalOrders: number;
  totalPayments: number;
  currentBalance: number;
};

export default function AdminBalancesPage() {
  const [resellers, setResellers] = useState<Reseller[]>([]);
  const [selectedResellerId, setSelectedResellerId] = useState("");
  const [balance, setBalance] = useState<Balance | null>(null);
  const [amount, setAmount] = useState("0");
  const [note, setNote] = useState("");

  useEffect(() => {
    fetch("/api/admin/resellers")
      .then((response) => response.json())
      .then((data) => {
        setResellers(data);
        if (data[0]?.id) setSelectedResellerId(data[0].id);
      });
  }, []);

  useEffect(() => {
    if (!selectedResellerId) return;
    void fetch(`/api/admin/resellers/${selectedResellerId}/balance`).then(async (response) => {
      if (!response.ok) {
        setBalance(null);
        return;
      }
      const data = (await response.json()) as Balance;
      if (
        typeof data.totalOrders === "number" &&
        typeof data.totalPayments === "number" &&
        typeof data.currentBalance === "number"
      ) {
        setBalance(data);
      } else {
        setBalance(null);
      }
    });
  }, [selectedResellerId]);

  async function registerPayment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await fetch("/api/admin/payments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        resellerId: selectedResellerId,
        amount: Number(amount),
        note,
      }),
    });

    const response = await fetch(`/api/admin/resellers/${selectedResellerId}/balance`);
    if (response.ok) {
      const data = (await response.json()) as Balance;
      if (
        typeof data.totalOrders === "number" &&
        typeof data.totalPayments === "number" &&
        typeof data.currentBalance === "number"
      ) {
        setBalance(data);
      }
    }
    setAmount("0");
    setNote("");
  }

  return (
    <div className="mx-auto w-full max-w-3xl p-4">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-semibold">Saldos das revendedoras</h1>
        <a className="text-sm underline" href="/admin/products">
          Produtos
        </a>
      </div>

      <select
        className="mb-4 w-full rounded border p-2"
        value={selectedResellerId}
        onChange={(event) => setSelectedResellerId(event.target.value)}
      >
        {resellers.map((reseller) => (
          <option key={reseller.id} value={reseller.id}>
            {reseller.name} ({reseller.email})
          </option>
        ))}
      </select>

      {balance && <BalanceSummary {...balance} />}

      <form className="mt-4 space-y-2 rounded border p-3" onSubmit={registerPayment}>
        <h2 className="font-medium">Registrar pagamento</h2>
        <input
          className="w-full rounded border p-2"
          type="number"
          step="0.01"
          min="0.01"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
        />
        <input
          className="w-full rounded border p-2"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Observação (opcional)"
        />
        <button className="rounded bg-black px-3 py-2 text-white" type="submit">
          Salvar pagamento
        </button>
      </form>
    </div>
  );
}
