import optimizeLocales from "@react-aria/optimize-locales-plugin";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import { VitePWA } from "vite-plugin-pwa";

const FLASK_URL = process.env.FLASK_URL ?? "http://127.0.0.1:5000";
const FLASK_PATHS = [
  "/api",
  "/static",
  "/legacy",
  "/notifications/count",
  "/notifications/mark_all_read",
  "/health",
  "/about",
  "/help",
  "/user_training",
  "/seekerdashboard",
  "/publisherdashboard",
  "/searchjob",
  "/postjobs",
  "/edit_job",
  "/delete_job",
  "/apply_job",
  "/add_favorite",
  "/remove_favorite",
  "/favorites",
  "/profile",
  "/editprofile",
  "/publisherprofile",
  "/editpublisherprofile",
  "/setting",
  "/logout",
  "/accessibility_map",
];

export default defineConfig({
  plugins: [
    { ...optimizeLocales.vite({ locales: ["en-US", "ar-AE"] }), enforce: "pre" },
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: "script-defer",
      includeAssets: ["favicon.svg", "icons/*.png"],
      manifest: {
        name: "AbilityHire",
        short_name: "AbilityHire",
        description: "Jobs, accessible places and support for people with disabilities",
        id: "/",
        start_url: "/",
        scope: "/",
        display: "standalone",
        background_color: "#f7f7f5",
        theme_color: "#f7f7f5",
        icons: [
          { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,woff2}"],
        navigateFallback: "/index.html",
        navigateFallbackAllowlist: [
          /^\/$/,
          /^\/(jobs|map|assistant|account)(\/|$)/,
          /^\/(login|signup|forgot-password)$/,
        ],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  server: {
    port: 5173,
    proxy: Object.fromEntries(FLASK_PATHS.map((path) => [path, { target: FLASK_URL }])),
  },
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: ["src/test/setup.ts"],
    css: false,
    testTimeout: 15_000,
  },
});
