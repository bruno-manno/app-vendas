// Blocks commands that delete data (seed, rollback) unless they target the test environment.
import { readFileSync } from "node:fs";

const { tool_input: input } = JSON.parse(readFileSync(0, "utf8"));
const command = input?.command ?? "";

const destructive = /\bseed:run\b|\bnpm (?:run|run-script)\b[^|;&]*\bseed\b|\bmigrate:(?:rollback|down)\b/;
const testEnvironment = /\bNODE_ENV=["']?test\b|--env[ =]test\b/;

// Checked one command at a time, so a test command cannot cover for another one next to it.
const blocked = command
  .split(/&&|\|\||[;\n|]/)
  .find((part) => destructive.test(part) && !testEnvironment.test(part));

if (blocked) {
  console.error(
    `Blocked: "${blocked.trim()}" deletes data from the DATABASE_URL database. ` +
      "For tests, use `npm run db:test:setup`. If the development database really must be reset, ask the user to run it.",
  );
  process.exit(2);
}
