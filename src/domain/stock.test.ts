import { describe, expect, it } from "vitest";
import { assertPositiveStockAdjustmentQuantity } from "@/domain/stock";

describe("assertPositiveStockAdjustmentQuantity", () => {
  it("accepts positive integers", () => {
    expect(() => assertPositiveStockAdjustmentQuantity(1)).not.toThrow();
  });

  it("rejects non-integers and non-positive", () => {
    expect(() => assertPositiveStockAdjustmentQuantity(0)).toThrow();
    expect(() => assertPositiveStockAdjustmentQuantity(1.5)).toThrow();
  });
});
