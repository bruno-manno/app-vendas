import { formatBRL } from "./format";

describe("formatBRL", () => {
  it("formats a number in pt-BR currency", () => {
    const s = formatBRL(99.9);
    expect(s).toContain("99");
    expect(s).toContain("R");
  });
});
