// Formats the edited file and reports what ESLint could not fix.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
const { tool_input: input } = JSON.parse(readFileSync(0, "utf8"));
const file = input?.file_path ? path.resolve(root, input.file_path) : "";
const [workspace] = path.relative(root, file).split(path.sep);

if (!["backend", "frontend"].includes(workspace) || !/\.(js|ts|tsx)$/.test(file)) process.exit(0);

// Each workspace may have its own version of the tools.
const { resolve } = createRequire(path.join(root, workspace, "package.json"));

function run(tool, bin, args) {
  let script;
  try {
    script = path.join(path.dirname(resolve(`${tool}/package.json`)), bin);
  } catch {
    return 0; // dependencies not installed
  }
  const result = spawnSync(process.execPath, [script, ...args, file], {
    cwd: path.join(root, workspace),
    encoding: "utf8",
  });
  if (result.status !== 0) console.error(result.stdout + result.stderr);
  return result.status;
}

const failures = [
  run("eslint", "bin/eslint.js", ["--fix"]),
  run("prettier", "bin/prettier.cjs", ["--write", "--log-level", "warn"]),
];
process.exit(failures.some((status) => status !== 0) ? 2 : 0);
