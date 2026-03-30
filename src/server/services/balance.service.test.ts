import { describe, expect, it, vi, beforeEach } from "vitest";

vi.mock("@/server/repositories/balance.repository", () => ({
  aggregateResellerBalanceTotals: vi.fn(),
}));

vi.mock("@/server/repositories/payment.repository", () => ({
  findResellerPayments: vi.fn(),
}));

import { aggregateResellerBalanceTotals } from "@/server/repositories/balance.repository";
import { findResellerPayments } from "@/server/repositories/payment.repository";
import { getResellerBalance, getResellerPaymentHistory } from "@/server/services/balance.service";

describe("balance.service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("computes balance from repository aggregates", async () => {
    vi.mocked(aggregateResellerBalanceTotals).mockResolvedValue({
      totalOrders: 100,
      totalPayments: 40,
    });

    const result = await getResellerBalance("store_1", "user_1");

    expect(aggregateResellerBalanceTotals).toHaveBeenCalledWith("store_1", "user_1");
    expect(result).toEqual({
      totalOrders: 100,
      totalPayments: 40,
      currentBalance: 60,
    });
  });

  it("delegates payment history to repository", async () => {
    const rows = [{ id: "p1", amount: 10, paidAt: new Date(), note: null }];
    vi.mocked(findResellerPayments).mockResolvedValue(rows as never);

    const out = await getResellerPaymentHistory("store_1", "user_1", { skip: 0, take: 20 });

    expect(findResellerPayments).toHaveBeenCalledWith("store_1", "user_1", { skip: 0, take: 20 });
    expect(out).toBe(rows);
  });
});
