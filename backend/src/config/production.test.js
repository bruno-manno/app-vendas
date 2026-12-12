const { assertProductionConfig } = require("./production");

const STRONG = "k3J9vQ2mX7pR5tW8yZ1aB4cD6eF0gH2j";

describe("assertProductionConfig", () => {
  it.each([
    ["missing", undefined],
    ["empty", ""],
    ["shorter than 32 characters", "k3J9vQ2mX7pR5tW8yZ1aB4cD6eF0gH2"],
    ["a placeholder", "change-me-in-docker-compose-change-me"],
  ])("refuses a JWT_SECRET that is %s", (_label, JWT_SECRET) => {
    expect(() => assertProductionConfig({ NODE_ENV: "production", JWT_SECRET })).toThrow(
      /JWT_SECRET/,
    );
  });

  it("accepts a strong secret", () => {
    expect(() =>
      assertProductionConfig({ NODE_ENV: "production", JWT_SECRET: STRONG }),
    ).not.toThrow();
  });

  it("does not get in the way of development", () => {
    expect(() =>
      assertProductionConfig({ NODE_ENV: "development", JWT_SECRET: "change-me" }),
    ).not.toThrow();
  });
});
