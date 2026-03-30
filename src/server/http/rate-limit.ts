import { readEnvFlag } from "@/lib/feature-flags";

type Bucket = {
  count: number;
  resetAt: number;
};

const buckets = new Map<string, Bucket>();

function readPositiveInt(value: string | undefined, fallback: number) {
  const n = value ? Number.parseInt(value, 10) : Number.NaN;
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

/** Overridable via env for stricter limits before Redis/Upstash is introduced. */
const WINDOW_MS = readPositiveInt(process.env.RATE_LIMIT_WINDOW_MS, 60_000);
const LIMIT_PER_WINDOW = readEnvFlag("RATE_LIMIT_STRICT")
  ? Math.min(60, readPositiveInt(process.env.RATE_LIMIT_MAX, 120))
  : readPositiveInt(process.env.RATE_LIMIT_MAX, 120);
const TRUST_PROXY_HEADERS = readEnvFlag("TRUST_PROXY_HEADERS");

function clientIpFromRequest(request: Request) {
  if (TRUST_PROXY_HEADERS) {
    const xff = request.headers.get("x-forwarded-for");
    if (xff) return xff.split(",")[0]?.trim() ?? "unknown";
    return request.headers.get("x-real-ip") ?? "unknown";
  }
  return "direct-client";
}

export function checkRateLimit(
  request: Request,
  options?: { keyPrefix?: string; keySuffix?: string },
) {
  const now = Date.now();
  const ip = clientIpFromRequest(request);
  const key = `${options?.keyPrefix ?? "api"}:${ip}:${request.method}:${new URL(request.url).pathname}:${options?.keySuffix ?? "-"}`;
  const current = buckets.get(key);

  if (!current || now > current.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return { allowed: true, remaining: LIMIT_PER_WINDOW - 1 };
  }

  current.count += 1;
  if (current.count > LIMIT_PER_WINDOW) {
    return { allowed: false, remaining: 0 };
  }
  return { allowed: true, remaining: LIMIT_PER_WINDOW - current.count };
}

export function __resetRateLimitForTests() {
  buckets.clear();
}
