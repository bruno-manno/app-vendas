import { z } from "zod";
import { logWarn } from "@/lib/logger";

const envSchema = z.object({
  DATABASE_URL: z.string().trim().min(1, { message: "DATABASE_URL is not set." }),
  JWT_SECRET: z.string().trim().min(1, { message: "JWT_SECRET is not set." }),
  JWT_ISSUER: z.string().trim().min(1).default("app-vendas"),
  JWT_AUDIENCE: z.string().trim().min(1).default("app-vendas-users"),
  NEXT_PUBLIC_WHATSAPP_NUMBER: z.string().optional(),
  WHATSAPP_NUMBER: z.string().optional(),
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
