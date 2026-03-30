import { describe, expect, it } from "vitest";
import { AppError } from "@/core/errors";
import { assertSameStore } from "@/server/repositories/tenant";

describe("assertSameStore", () => {
  it("allows matching store ids", () => {
    expect(() => assertSameStore("store_a", "store_a")).not.toThrow();
  });

  it("allows null row store (legacy rows)", () => {
    expect(() => assertSameStore("store_a", null)).not.toThrow();
  });

  it("throws when row belongs to another tenant", () => {
    expect(() => assertSameStore("store_a", "store_b")).toThrow(AppError);
  });
});
