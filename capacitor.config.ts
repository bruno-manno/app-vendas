import type { CapacitorConfig } from "@capacitor/cli";

// Dev WebView URL. Default uses the device loopback forwarded by adb (works with USB or wireless debugging).
// Run once per adb session: adb reverse tcp:3000 tcp:3000
// To use your PC's Wi‑Fi IP instead, set CAPACITOR_DEV_SERVER_URL=http://<ip>:3000 and run: npx cap sync android
const devServerUrl =
  process.env.CAPACITOR_DEV_SERVER_URL ?? "http://127.0.0.1:3000";

const config: CapacitorConfig = {
  appId: "com.appvendas.mobile",
  appName: "App Vendas",
  webDir: "public",
  server: {
    url: devServerUrl,
    androidScheme: "http",
    cleartext: true,
    errorPath: "mobile-connection-error.html",
  },
  android: {
    allowMixedContent: false,
  },
};

export default config;