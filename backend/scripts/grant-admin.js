const { loadEnv } = require("../src/config/env");
loadEnv();

const knex = require("../src/db/knex");
const { grantAdmin } = require("../src/lib/grantAdmin");

async function run() {
  const email = process.argv[2];
  if (!email) {
    throw new Error("Uso: npm run admin:grant -- email@exemplo.com");
  }
  const user = await grantAdmin(email);
  console.log(`[admin:grant] ${user.name} <${user.email}> (id ${user.id}) agora é admin.`);
}

run()
  .catch((error) => {
    console.error("[admin:grant]", error.message || error.code || error);
    process.exitCode = 1;
  })
  .finally(() => knex.destroy());
