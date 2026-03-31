import { z } from "zod";
import { logWarn } from "@/lib/logger";

const envSchema = z.object({
  DATABASE_URL: z.string().trim().min(1, { message: "DATABASE_URL is not set." }),
  JWT_SECRET: z.string().trim().min(1, { message: "JWT_SECRET is not set." }),
  JWT_ISSUER: z.string().trim().min(1).default("app-vendas"),
  JWT_AUDIENCE: z.string().trim().min(1).default("app-vendas-users"),
  NEXT_PUBLIC_WHATSAPP_NUMBER: z.string().optional(),
  WHATSAPP_NUMBER: z.string().optional(),
  /** Stripe secret (test or live). Required for checkout and webhooks in environments that process payments. */
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  /** Public site URL for Stripe success/cancel redirects (e.g. http://localhost:3000). */
  NEXT_PUBLIC_APP_URL: z.string().optional(),
  /** Secret for cron / internal jobs (e.g. monthly order archiving). */
  CRON_SECRET: z.string().optional(),
  /** S3-compatible object storage (production uploads). */
  STORAGE_BUCKET: z.string().optional(),
  STORAGE_ACCESS_KEY: z.string().optional(),
  STORAGE_SECRET_KEY: z.string().optional(),
  STORAGE_REGION: z.string().optional(),
  /** Custom endpoint (required for Cloudflare R2, MinIO, etc.). */
  STORAGE_ENDPOINT: z.string().optional(),
  /** Public base URL for objects (no trailing slash), e.g. https://pub-xxx.r2.dev or custom CDN domain. */
  STORAGE_PUBLIC_URL: z.string().optional(),
});

let parsedEnv: z.infer<typeof envSchema> | null = null;
let warnedWeakJwtSecret = false;

function getEnv() {
  if (parsedEnv) return parsedEnv;
  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    const message = result.error.issues[0]?.message ?? "Invalid environment configuration.";
    throw new Error(message);
  }
  if (result.data.JWT_SECRET.length < 32) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("JWT_SECRET must contain at least 32 characters in production.");
    }
    if (!warnedWeakJwtSecret) {
      warnedWeakJwtSecret = true;
      logWarn("env.weak_jwt_secret", {
        message: "JWT_SECRET shorter than 32 characters. Use a stronger secret in production.",
      });
    }
  }
  parsedEnv = result.data;
  return parsedEnv;
}

export function getJwtSecret() {
  return getEnv().JWT_SECRET;
}

export function getJwtIssuer() {
  return getEnv().JWT_ISSUER;
}

export function getJwtAudience() {
  return getEnv().JWT_AUDIENCE;
}

export function getWhatsappNumberEnv() {
  const env = getEnv();
  const raw = env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? env.WHATSAPP_NUMBER ?? "";
  return raw.replace(/\D/g, "");
}

export function getStripeSecretKey() {
  const key = getEnv().STRIPE_SECRET_KEY;
  if (!key?.trim()) {
    throw new Error("STRIPE_SECRET_KEY is not configured.");
  }
  return key.trim();
}

export function getStripeWebhookSecret() {
  const secret = getEnv().STRIPE_WEBHOOK_SECRET;
  if (!secret?.trim()) {
    throw new Error("STRIPE_WEBHOOK_SECRET is not configured.");
  }
  return secret.trim();
}

export function getPublicAppUrl() {
  const url = getEnv().NEXT_PUBLIC_APP_URL?.trim();
  if (url) return url.replace(/\/$/, "");
  return "http://localhost:3000";
}

export function getCronSecret() {
  return getEnv().CRON_SECRET?.trim() ?? "";
}

export function getStorageEnv() {
  const env = getEnv();
  return {
    bucket: env.STORAGE_BUCKET?.trim(),
    accessKey: env.STORAGE_ACCESS_KEY?.trim(),
    secretKey: env.STORAGE_SECRET_KEY?.trim(),
    region: env.STORAGE_REGION?.trim(),
    endpoint: env.STORAGE_ENDPOINT?.trim(),
    publicUrl: env.STORAGE_PUBLIC_URL?.trim(),
  };
}
