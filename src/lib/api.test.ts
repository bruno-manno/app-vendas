import { describe, expect, it } from "vitest";
import { mapRouteError } from "@/lib/api";
import { AppError } from "@/core/errors";

describe("mapRouteError", () => {
  it("maps AppError CONFLICT to HTTP 409", async () => {
    const res = mapRouteError(new AppError("CONFLICT", "Conflito.", { expose: true }), {});
    expect(res.status).toBe(409);
    const body = (await res.json()) as { message?: string };
    expect(body.message).toBe("Conflito.");
  });
});
