import { describe, expect, it } from "vitest";
import { computeResellerBalance } from "@/domain/balance";

describe("computeResellerBalance", () => {
  it("returns debt as orders minus payments", () => {
    expect(computeResellerBalance(100, 40)).toEqual({
      totalOrders: 100,
      totalPayments: 40,
      currentBalance: 60,
    });
  });
});
