import type { NextConfig } from "next";
import nextPwa from "next-pwa";

const withPWA = nextPwa({
  dest: "public",
  register: true,
  skipWaiting: true,
  disable: process.env.NODE_ENV === "development",
  // Prevent caching of private APIs and cache only public catalog/assets.
  // next-pwa reads `runtimeCaching` directly and passes it to Workbox.
  runtimeCaching: [
    // Catalog pages (HTML navigations)
    {
      urlPattern: /^https?:\/\/[^/]+\/catalog\/.*$/i,
      handler: "NetworkFirst",
      options: {
        cacheName: "catalog-pages",
        expiration: { maxEntries: 128, maxAgeSeconds: 24 * 60 * 60 },
      },
    },
    {
      urlPattern: /^https?:\/\/[^/]+\/p\/.*$/i,
      handler: "NetworkFirst",
      options: {
        cacheName: "catalog-pages",
        expiration: { maxEntries: 128, maxAgeSeconds: 24 * 60 * 60 },
      },
    },

    // Images
    {
      urlPattern: /\.(?:jpg|jpeg|gif|png|svg|ico|webp)$/i,
      handler: "StaleWhileRevalidate",
      options: {
        cacheName: "static-image-assets",
        expiration: { maxEntries: 64, maxAgeSeconds: 24 * 60 * 60 },
      },
    },

    // Fonts (Google)
    {
      urlPattern: /^https:\/\/fonts\.(?:gstatic)\.com\/.*$/i,
      handler: "CacheFirst",
      options: {
        cacheName: "google-fonts-webfonts",
        expiration: { maxEntries: 4, maxAgeSeconds: 31536e3 },
      },
    },
    {
      urlPattern: /^https:\/\/fonts\.(?:googleapis)\.com\/.*$/i,
      handler: "StaleWhileRevalidate",
      options: {
        cacheName: "google-fonts-stylesheets",
        expiration: { maxEntries: 4, maxAgeSeconds: 604800 },
      },
    },

    // Static font files
    {
      urlPattern: /\.(?:eot|otf|ttc|ttf|woff|woff2|font\.css)$/i,
      handler: "StaleWhileRevalidate",
      options: {
        cacheName: "static-font-assets",
        expiration: { maxEntries: 4, maxAgeSeconds: 604800 },
      },
    },

    // Next image optimization
    {
      urlPattern: /\/_next\/image\?url=.+$/i,
      handler: "StaleWhileRevalidate",
      options: {
        cacheName: "next-image",
        expiration: { maxEntries: 64, maxAgeSeconds: 24 * 60 * 60 },
      },
    },

    // JS chunks
    {
      urlPattern: /\.(?:js)$/i,
      handler: "StaleWhileRevalidate",
      options: {
        cacheName: "static-js-assets",
        expiration: { maxEntries: 32, maxAgeSeconds: 86400 },
      },
    },

    // CSS
    {
      urlPattern: /\.(?:css|less)$/i,
      handler: "StaleWhileRevalidate",
      options: {
        cacheName: "static-style-assets",
        expiration: { maxEntries: 32, maxAgeSeconds: 86400 },
      },
    },
  ],
});

const nextConfig: NextConfig = {
  poweredByHeader: false,
};

export default withPWA(nextConfig);
