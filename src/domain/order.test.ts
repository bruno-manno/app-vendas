import { describe, expect, it } from "vitest";
import { OrderStatus } from "@prisma/client";
import {
  aggregateCheckoutLines,
  assertOrderNotCancelled,
  CANCELLABLE_ORDER_STATUSES,
} from "@/domain/order";

describe("aggregateCheckoutLines", () => {
  it("merges duplicate variant lines", () => {
    const out = aggregateCheckoutLines([
      { variantId: "a", quantity: 2 },
      { variantId: "a", quantity: 3 },
    ]);
    expect(out).toEqual([{ variantId: "a", quantity: 5 }]);
  });

  it("rejects non-positive quantity", () => {
    expect(() => aggregateCheckoutLines([{ variantId: "a", quantity: 0 }])).toThrow();
  });
});

describe("order lifecycle helpers", () => {
  it("lists cancellable statuses", () => {
    expect(CANCELLABLE_ORDER_STATUSES).toContain(OrderStatus.PENDING);
    expect(CANCELLABLE_ORDER_STATUSES).toContain(OrderStatus.PREPARING);
  });

  it("rejects updates on cancelled orders", () => {
    expect(() => assertOrderNotCancelled(OrderStatus.CANCELLED)).toThrow();
  });
});
