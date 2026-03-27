declare module "next-pwa" {
  import type { NextConfig } from "next";

  type NextPwaOptions = {
    dest?: string;
    disable?: boolean;
    register?: boolean;
    skipWaiting?: boolean;
    runtimeCaching?: unknown;
  };

  function nextPwa(options?: NextPwaOptions): (config: NextConfig) => NextConfig;
  export default nextPwa;
}
