import type { CapacitorConfig } from "@capacitor/cli";

const configuredServerUrl = process.env.CAPACITOR_SERVER_URL?.trim();

const config: CapacitorConfig = {
  appId: "com.appvendas.mobile",
  appName: "App Vendas",
  webDir: "public",
  server: {
    url: configuredServerUrl || "https://appvendas.example.com",
    androidScheme: "https",
    cleartext: false,
    errorPath: "mobile-connection-error.html",
  },
  android: {
    allowMixedContent: false,
  },
};

export default config;
