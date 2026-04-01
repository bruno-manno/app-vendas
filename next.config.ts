import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  async redirects() {
    return [
      {
        source: "/reseller/product/:id",
        destination: "/reseller/catalog/:id",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
