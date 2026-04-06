const { execSync } = require("child_process");
const path = require("path");

module.exports = async function globalSetup() {
  const cwd = path.join(__dirname);
  const env = { ...process.env, NODE_ENV: "test" };
  if (!env.DATABASE_URL) {
    throw new Error(
      "DATABASE_URL must be set for backend integration tests (e.g. start Postgres and export DATABASE_URL).",
    );
  }
  execSync("npx knex migrate:latest", { cwd, env, stdio: "inherit" });
  execSync("npx knex seed:run", { cwd, env, stdio: "inherit" });
};
