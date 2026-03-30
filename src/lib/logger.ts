type LogLevel = "info" | "warn" | "error";

const SENSITIVE_KEYS = new Set(["password", "passwordHash", "token", "authorization", "cookie", "jwt"]);

function redact(value: unknown): unknown {
  if (!value || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map(redact);

  const input = value as Record<string, unknown>;
  const output: Record<string, unknown> = {};
  for (const [key, child] of Object.entries(input)) {
    if (SENSITIVE_KEYS.has(key)) {
      output[key] = "[redacted]";
      continue;
    }
    output[key] = redact(child);
  }
  return output;
}

function writeLog(level: LogLevel, event: string, payload: Record<string, unknown> = {}) {
  const safePayload = redact(payload) as Record<string, unknown>;
  const line = JSON.stringify({
    ts: new Date().toISOString(),
    level,
    event,
    ...safePayload,
  });
  if (level === "error") {
    console.error(line);
  } else {
    console.log(line);
  }
}

export function getRequestIdFromHeaders(request: Request): string | undefined {
  const a = request.headers.get("x-request-id")?.trim();
  if (a) return a;
  const b = request.headers.get("x-correlation-id")?.trim();
  return b || undefined;
}

export function withRequestLogPayload(request: Request, payload: Record<string, unknown> = {}) {
  const requestId = getRequestIdFromHeaders(request);
  const requestMeta: Record<string, unknown> = {
    method: request.method,
    path: new URL(request.url).pathname,
    ...payload,
  };
  return requestId ? { ...requestMeta, requestId } : requestMeta;
}

export function logEvent(event: string, payload: Record<string, unknown> = {}): void {
  writeLog("info", event, payload);
}

export function logWarn(event: string, payload: Record<string, unknown> = {}): void {
  writeLog("warn", event, payload);
}

export function logError(event: string, error: unknown, payload: Record<string, unknown> = {}): void {
  const safeError =
    error instanceof Error
      ? { name: error.name, message: error.message }
      : { message: "unknown_error" };
  writeLog("error", event, { ...payload, error: safeError });
}
