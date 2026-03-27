import { describe, expect, it } from "vitest";
import { checkoutSchema, idParamSchema, paginationQuerySchema, paymentCreateSchema } from "@/server/validation/schemas";

describe("validation schemas", () => {
  it("rejects invalid UUID params", () => {
    const parsed = idParamSchema.safeParse({ id: "abc" });
    expect(parsed.success).toBe(false);
  });

  it("applies pagination defaults", () => {
    const parsed = paginationQuerySchema.parse({});
    expect(parsed.page).toBe(1);
    expect(parsed.limit).toBe(20);
  });

  it("rejects empty checkout items", () => {
    const parsed = checkoutSchema.safeParse({ items: [] });
    expect(parsed.success).toBe(false);
  });

  it("requires valid reseller UUID on payment", () => {
    const parsed = paymentCreateSchema.safeParse({ resellerId: "not-uuid", amount: 10 });
    expect(parsed.success).toBe(false);
  });

  it("accepts cuid-like IDs used by Prisma", () => {
    const parsed = idParamSchema.safeParse({ id: "ckz8h3h2p0001x4abc123defg" });
    expect(parsed.success).toBe(true);
  });
});
