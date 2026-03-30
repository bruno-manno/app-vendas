import { ok } from "@/lib/api";

/** Lightweight smoke check for deploy probes and integration tests (no DB). */
export async function GET() {
  return ok({ ok: true, service: "app-vendas" });
}
