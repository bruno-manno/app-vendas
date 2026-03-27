import { describe, expect, it } from "vitest";
import { parseJsonBody } from "@/server/validation/request";

describe("parseJsonBody", () => {
  it("parses valid json payload", async () => {
    const request = new Request("http://localhost/api/test", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ a: 1 }),
    });
    await expect(parseJsonBody(request)).resolves.toEqual({ a: 1 });
  });

  it("rejects non-json content type", async () => {
    const request = new Request("http://localhost/api/test", {
      method: "POST",
      headers: { "content-type": "text/plain" },
      body: "abc",
    });
    await expect(parseJsonBody(request)).rejects.toThrow("Corpo da requisição inválido.");
  });
});
