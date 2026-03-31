/**
 * Ambiente local: aplica migrações, regenera o Prisma Client e (fora de production)
 * roda o seed para garantir usuários demo (admin@example.com, reseller@example.com).
 */
import { spawnSync } from "node:child_process";

function run(label, command, args) {
  const r = spawnSync(command, args, { stdio: "inherit", shell: true });
  if (r.status !== 0) {
    console.error(`Falha em: ${label}`);
    process.exit(r.status ?? 1);
  }
}

run("prisma migrate deploy", "npx", ["prisma", "migrate", "deploy"]);
run("prisma generate", "npx", ["prisma", "generate"]);

if (process.env.NODE_ENV === "production") {
  console.log("NODE_ENV=production: seed ignorado.");
} else {
  run("prisma db seed", "npx", ["prisma", "db", "seed"]);
}
