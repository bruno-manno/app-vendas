const { resolveTestDatabaseUrl } = require("./testDatabase");

describe("resolveTestDatabaseUrl", () => {
  it("uses TEST_DATABASE_URL even when DATABASE_URL is set", () => {
    const url = resolveTestDatabaseUrl({
      DATABASE_URL: "postgres://u:p@localhost:5432/app_vendas",
      TEST_DATABASE_URL: "postgres://u:p@localhost:5432/app_vendas_test",
    });
    expect(url).toBe("postgres://u:p@localhost:5432/app_vendas_test");
  });

  it("never falls back to DATABASE_URL", () => {
    const url = resolveTestDatabaseUrl({
      DATABASE_URL: "postgres://u:p@db.example.com:5432/app_vendas",
    });
    expect(url).toBe("postgres://postgres:postgres@localhost:5432/app_vendas_test");
  });

  it("builds the local URL from the DB_* variables", () => {
    const url = resolveTestDatabaseUrl({
      DB_HOST: "db",
      DB_PORT: "6000",
      DB_USER: "me",
      DB_PASSWORD: "p@ss",
      DB_NAME: "shop",
    });
    expect(url).toBe("postgres://me:p%40ss@db:6000/shop_test");
  });

  it.each([
    ["TEST_DATABASE_URL", { TEST_DATABASE_URL: "postgres://u:p@localhost:5432/app_vendas" }],
    ["DB_TEST_NAME", { DB_TEST_NAME: "app_vendas" }],
    ["an URL without a database", { TEST_DATABASE_URL: "postgres://u:p@localhost:5432" }],
  ])("refuses a database that does not end in _test (%s)", (_label, env) => {
    expect(() => resolveTestDatabaseUrl(env)).toThrow(/_test/);
  });

  it("does not leak the password in the error", () => {
    expect(() =>
      resolveTestDatabaseUrl({ TEST_DATABASE_URL: "postgres://u:hunter2@localhost/app_vendas" }),
    ).toThrow(expect.objectContaining({ message: expect.not.stringContaining("hunter2") }));
  });
});

describe("knexfile", () => {
  const original = { ...process.env };
  afterEach(() => {
    process.env = { ...original };
  });

  it("points the test environment at the test database, not DATABASE_URL", () => {
    process.env.DATABASE_URL = "postgres://u:p@localhost:5432/app_vendas";
    process.env.TEST_DATABASE_URL = "postgres://u:p@localhost:5432/app_vendas_test";
    jest.isolateModules(() => {
      const config = require("../../knexfile");
      expect(config.test.connection).toBe("postgres://u:p@localhost:5432/app_vendas_test");
      expect(config.production.connection).toBe("postgres://u:p@localhost:5432/app_vendas");
    });
  });
});
