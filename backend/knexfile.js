require("dotenv").config();

const shared = {
  client: "pg",
  connection: process.env.DATABASE_URL,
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
    connection: process.env.DATABASE_URL,
  },
  production: { ...shared },
};
