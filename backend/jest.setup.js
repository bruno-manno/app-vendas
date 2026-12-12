process.env.NODE_ENV = "test";
const { loadEnv } = require("./src/config/env");
loadEnv();
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-jwt-secret-for-ci-only";
