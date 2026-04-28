process.env.NODE_ENV = "test";
const { loadEnv } = require("./src/config/env");
loadEnv();
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-jwt-secret-for-ci-only";
// knexfile loads dotenv later; dotenv does not override existing vars — keep tests off POC mode
process.env.POC_ADMIN_REGISTRATION = "false";
