const { loadEnv } = require("./src/config/env");
const { resolveTestDatabaseUrl } = require("./src/config/testDatabase");

loadEnv();

const localDbHost = process.env.DB_HOST || "localhost";
const localDbPort = process.env.DB_PORT || "5432";
const localDbUser = process.env.DB_USER || "postgres";
const localDbPassword = process.env.DB_PASSWORD || "postgres";
const localDbName = process.env.DB_NAME || "app_vendas";

function localPostgresUrl(dbName) {
  return `postgres://${localDbUser}:${localDbPassword}@${localDbHost}:${localDbPort}/${dbName}`;
}

const shared = {
  client: "pg",
  connection: process.env.DATABASE_URL || localPostgresUrl(localDbName),
  migrations: {
    directory: "./db/migrations",
  },
  seeds: {
    directory: "./db/seeds",
  },
};

module.exports = {
  development: { ...shared },
  // Lazy: an invalid test database must only fail when the test environment is used.
  get test() {
    return { ...shared, connection: resolveTestDatabaseUrl() };
  },
  production: { ...shared },
};
