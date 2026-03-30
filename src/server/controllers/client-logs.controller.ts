import { fail, ok } from "@/lib/api";
import { logEvent, withRequestLogPayload } from "@/lib/logger";
import { checkRateLimit } from "@/server/http/rate-limit";
import { parseJsonBody } from "@/server/validation/request";
import { z } from "zod";

const clientLogSchema = z.object({
  level: z.enum(["info", "warn", "error"]).default("info"),
  source: z.string().trim().max(100).default("web-client"),
  message: z.string().trim().max(500),
  filename: z.string().trim().max(400).optional(),
  lineno: z.number().int().min(0).optional(),
  colno: z.number().int().min(0).optional(),
  userAgent: z.string().trim().max(400).optional(),
});

export async function acceptClientLog(request: Request) {
  const rate = checkRateLimit(request, { keyPrefix: "client-logs" });
  if (!rate.allowed) {
    return fail("Muitas requisições. Tente novamente em instantes.", 429, "TOO_MANY_REQUESTS");
  }

  try {
    const parsed = clientLogSchema.parse(await parseJsonBody(request));
    logEvent("client.log", withRequestLogPayload(request, parsed as Record<string, unknown>));
    return ok({ accepted: true }, 202);
  } catch {
    return fail("Payload de log inválido.", 400, "BAD_REQUEST");
  }
}
