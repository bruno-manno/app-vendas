const { execSync } = require("child_process");
const path = require("path");
const { loadEnv } = require("./src/config/env");

module.exports = async function globalSetup() {
  const cwd = path.join(__dirname);
  process.env.NODE_ENV = "test";
  loadEnv();
  const env = { ...process.env, NODE_ENV: "test" };
  execSync("npm run db:test:setup", { cwd, env, stdio: "inherit" });
};
