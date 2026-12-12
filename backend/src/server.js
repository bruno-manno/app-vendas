const { loadEnv } = require("./config/env");
loadEnv();

const { assertProductionConfig } = require("./config/production");
try {
  assertProductionConfig();
} catch (error) {
  console.error(`[config] ${error.message}`);
  process.exit(1);
}

const Sentry = require("@sentry/node");
const app = require("./app");

if (process.env.SENTRY_DSN) {
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    environment: process.env.NODE_ENV || "development",
    tracesSampleRate: process.env.NODE_ENV === "production" ? 0.1 : 1.0,
  });
}

const port = Number.parseInt(process.env.PORT || "4000", 10);

if (!process.env.JWT_SECRET) {
  console.warn("Warning: JWT_SECRET is not set");
}
if (process.env.NODE_ENV === "production" && !process.env.CORS_ORIGIN) {
  console.warn("Warning: CORS_ORIGIN is not set in production");
}

app.listen(port, "0.0.0.0", () => {
  console.log(`API listening on http://0.0.0.0:${port}`);
});
