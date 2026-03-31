import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/server/db/client", () => ({
  db: {
    $transaction: async (fn: (tx: unknown) => Promise<unknown>) => fn({}),
  },
}));

const stockState = { value: 1 };

vi.mock("@/server/repositories/variant.repository", () => ({
  findVariantInStore: vi.fn(async () => ({
    id: "variant_1",
    stockQuantity: stockState.value,
    resellerPrice: 10,
  })),
  decrementVariantStockIfSufficient: vi.fn(async () => {
    if (stockState.value <= 0) {
      return { count: 0 };
    }
    stockState.value -= 1;
    return { count: 1 };
  }),
  incrementVariantStock: vi.fn(async () => ({ count: 1 })),
}));

vi.mock("@/server/repositories/order.repository", () => ({
  createPaidOrderWithItems: vi.fn(async () => ({
    id: crypto.randomUUID(),
    status: "PAID",
    items: [],
  })),
  findAdminOrders: vi.fn(),
  findOrderByIdempotencyKey: vi.fn(async () => null),
  findOrderWithAdminInclude: vi.fn(),
  findOrderWithItemsByStore: vi.fn(),
  findResellerOrders: vi.fn(),
  updateOrderStatusMany: vi.fn(),
}));

vi.mock("@/lib/logger", () => ({
  logEvent: vi.fn(),
}));

describe("createPaidOrderAfterStripeCheckout concurrency", () => {
  beforeEach(() => {
    stockState.value = 1;
  });

  it("allows only one checkout for the last available item", async () => {
    const { createPaidOrderAfterStripeCheckout } = await import("@/server/services/order.service");

    const stripeMeta = {
      sessionId: "cs_test_1",
      paymentIntentId: "pi_1",
      feeAmount: 0.5,
      paidAt: new Date(),
    };

    const first = createPaidOrderAfterStripeCheckout(
      "store_1",
      "reseller_1",
      [{ variantId: "variant_1", quantity: 1 }],
      stripeMeta,
    );
    const second = createPaidOrderAfterStripeCheckout(
      "store_1",
      "reseller_1",
      [{ variantId: "variant_1", quantity: 1 }],
      { ...stripeMeta, sessionId: "cs_test_2" },
    );
    const results = await Promise.allSettled([first, second]);

    const successCount = results.filter((entry) => entry.status === "fulfilled").length;
    const failureCount = results.filter((entry) => entry.status === "rejected").length;
    expect(successCount).toBe(1);
    expect(failureCount).toBe(1);
  });
});
