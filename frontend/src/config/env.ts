type AppEnv = "development" | "staging" | "production";

const appEnvRaw = (process.env.EXPO_PUBLIC_APP_ENV || "development").toLowerCase();
export const appEnv: AppEnv =
  appEnvRaw === "production" || appEnvRaw === "staging" ? appEnvRaw : "development";

const apiUrlByEnv: Record<AppEnv, string | undefined> = {
  development: process.env.EXPO_PUBLIC_API_URL,
  staging: process.env.EXPO_PUBLIC_API_URL_STAGING || process.env.EXPO_PUBLIC_API_URL,
  production: process.env.EXPO_PUBLIC_API_URL_PRODUCTION || process.env.EXPO_PUBLIC_API_URL,
};

export const apiBaseUrl = apiUrlByEnv[appEnv] || "http://localhost:4000";

if (__DEV__) {
  console.log(`[env] EXPO_PUBLIC_APP_ENV=${appEnv} apiBaseUrl=${apiBaseUrl}`);
}

if (appEnv === "production" && /localhost|127\.0\.0\.1/.test(apiBaseUrl)) {
  console.warn("[env] Production build is using localhost API URL. Set EXPO_PUBLIC_API_URL_PRODUCTION.");
}
