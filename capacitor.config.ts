import type { CapacitorConfig } from "@capacitor/cli";

const configuredServerUrl = process.env.CAPACITOR_SERVER_URL?.trim();

const config: CapacitorConfig = {
  appId: "com.appvendas.mobile",
  appName: "App Vendas",
  webDir: "public",
  server: {
    url: configuredServerUrl || "http://10.0.2.2:3000",
    androidScheme: "http",
    cleartext: true,
    errorPath: "mobile-connection-error.html",
  },
  android: {
    allowMixedContent: false,
  },
};

export default config;
