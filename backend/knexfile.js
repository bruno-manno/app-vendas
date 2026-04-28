const { loadEnv } = require("./src/config/env");

loadEnv();

const localDbHost = process.env.DB_HOST || "localhost";
const localDbPort = process.env.DB_PORT || "5432";
const localDbUser = process.env.DB_USER || "postgres";
const localDbPassword = process.env.DB_PASSWORD || "postgres";
const localDbName = process.env.DB_NAME || "app_vendas";
const localTestDbName = process.env.DB_TEST_NAME || `${localDbName}_test`;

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
  test: {
    ...shared,
    connection: process.env.DATABASE_URL || process.env.TEST_DATABASE_URL || localPostgresUrl(localTestDbName),
  },
  production: { ...shared },
};
