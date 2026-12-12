/**
 * Resolves the database used by the automated tests.
 *
 * The test setup runs the seed, which deletes every user and order. DATABASE_URL is
 * therefore never used here, and any database whose name does not end in `_test` is refused.
 *
 * @param {Record<string, string | undefined>} [env]
 * @returns {string}
 */
function resolveTestDatabaseUrl(env = process.env) {
  const url = env.TEST_DATABASE_URL || localTestDatabaseUrl(env);
  const dbName = databaseName(url);
  if (!dbName.endsWith("_test")) {
    throw new Error(
      `Refusing to use database "${dbName}" for tests: its name must end in "_test". ` +
        "Check TEST_DATABASE_URL (or DB_TEST_NAME).",
    );
  }
  return url;
}

function localTestDatabaseUrl(env) {
  const host = env.DB_HOST || "localhost";
  const port = env.DB_PORT || "5432";
  const user = encodeURIComponent(env.DB_USER || "postgres");
  const password = encodeURIComponent(env.DB_PASSWORD || "postgres");
  const name = env.DB_TEST_NAME || `${env.DB_NAME || "app_vendas"}_test`;
  return `postgres://${user}:${password}@${host}:${port}/${name}`;
}

function databaseName(url) {
  return decodeURIComponent(new URL(url).pathname.replace(/^\//, ""));
}

module.exports = { resolveTestDatabaseUrl, databaseName };
