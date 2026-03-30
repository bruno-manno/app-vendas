import { describe, expect, it } from "vitest";
import { parsePagination } from "@/server/http/pagination";

describe("parsePagination", () => {
  it("uses defaults for missing query", () => {
    const p = parsePagination("http://localhost/api/x");
    expect(p.page).toBe(1);
    expect(p.limit).toBe(20);
    expect(p.skip).toBe(0);
  });

  it("computes skip from page and limit", () => {
    const p = parsePagination("http://localhost/api/x?page=3&limit=10");
    expect(p.page).toBe(3);
    expect(p.limit).toBe(10);
    expect(p.skip).toBe(20);
  });
});
