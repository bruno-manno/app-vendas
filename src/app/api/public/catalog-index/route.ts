import { ok } from "@/lib/api";
import { listPublicCatalogResellers } from "@/server/repositories/user.repository";

export async function GET() {
  const resellers = await listPublicCatalogResellers();
  return ok(resellers);
}
