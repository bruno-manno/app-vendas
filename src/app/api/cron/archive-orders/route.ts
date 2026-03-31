import { fail, ok } from "@/lib/api";
import { getCronSecret } from "@/lib/env";
import { runMonthlyOrderArchiveJob } from "@/server/services/orderArchive.service";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const secret = getCronSecret();
  if (!secret) {
    return fail("Serviço não configurado.", 503);
  }
  const auth = request.headers.get("authorization");
  if (auth !== `Bearer ${secret}`) {
    return fail("Não autorizado", 401);
  }

  const result = await runMonthlyOrderArchiveJob();
  return ok(result);
}
