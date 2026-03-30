import { describe, expect, it } from "vitest";
import { __resetRateLimitForTests, checkRateLimit } from "@/server/http/rate-limit";

function buildRequest(path: string) {
  return new Request(`http://localhost${path}`, {
    method: "POST",
    headers: {
      "x-forwarded-for": "127.0.0.1",
      "content-type": "application/json",
    },
    body: JSON.stringify({ ok: true }),
  });
}

describe("rate limit", () => {
  it("blocks requests after limit", () => {
    __resetRateLimitForTests();
    let denied = false;
    for (let index = 0; index < 130; index += 1) {
      const result = checkRateLimit(buildRequest("/api/admin/orders"), { keyPrefix: "test" });
      if (!result.allowed) {
        denied = true;
        break;
      }
    }
    expect(denied).toBe(true);
  });
});
