/**
 * Remove a pasta .next (cache de build/dev). Use quando aparecer ENOENT em
 * routes-manifest.json ou packs do webpack com o servidor rodando.
 */
import { existsSync, rmSync } from "node:fs";
import { join } from "node:path";

const dir = join(process.cwd(), ".next");
if (existsSync(dir)) {
  rmSync(dir, { recursive: true, force: true });
  process.stdout.write("Pasta .next removida. Rode npm run dev de novo.\n");
} else {
  process.stdout.write("Nada a limpar: .next não existe.\n");
}
