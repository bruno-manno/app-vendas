const { execSync } = require("child_process");
const { Client } = require("pg");

const { loadEnv } = require("../src/config/env");

loadEnv();

const defaultAdminUrl = "postgres://postgres:postgres@localhost:5432/postgres";
const testDbUrl =
  process.env.TEST_DATABASE_URL ||
  process.env.DATABASE_URL ||
  "postgres://postgres:postgres@localhost:5432/app_vendas_test";

function buildAdminUrl(connectionUrl) {
  const parsed = new URL(connectionUrl);
  parsed.pathname = "/postgres";
  return parsed.toString();
}

async function ensureDatabaseExists() {
  const target = new URL(testDbUrl);
  const dbName = target.pathname.replace(/^\//, "");
  if (!dbName) {
    throw new Error("Invalid test database name in DATABASE_URL/TEST_DATABASE_URL.");
  }

  const adminUrl = process.env.TEST_DB_ADMIN_URL || buildAdminUrl(testDbUrl) || defaultAdminUrl;
  const client = new Client({ connectionString: adminUrl });
  await client.connect();
  try {
    const exists = await client.query("SELECT 1 FROM pg_database WHERE datname = $1", [dbName]);
    if (exists.rowCount === 0) {
      await client.query(`CREATE DATABASE "${dbName.replace(/"/g, "\"\"")}"`);
      console.log(`[db:test:setup] Created database ${dbName}`);
    } else {
      console.log(`[db:test:setup] Database ${dbName} already exists`);
    }
  } finally {
    await client.end();
  }
}

async function run() {
  process.env.NODE_ENV = "test";
  process.env.DATABASE_URL = testDbUrl;
  await ensureDatabaseExists();
  execSync("npx knex migrate:latest", { cwd: process.cwd(), stdio: "inherit", env: process.env });
  execSync("npx knex seed:run", { cwd: process.cwd(), stdio: "inherit", env: process.env });
}

run().catch((error) => {
  if (error && typeof error === "object" && "code" in error && error.code === "ECONNREFUSED") {
    console.error(
      "[db:test:setup] Failed: Postgres is not reachable. Start PostgreSQL or set TEST_DATABASE_URL/TEST_DB_ADMIN_URL to a reachable instance.",
    );
  } else {
    console.error("[db:test:setup] Failed:", error);
  }
  process.exit(1);
});
