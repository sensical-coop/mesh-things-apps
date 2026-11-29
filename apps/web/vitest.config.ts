import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// Not vite.config.ts: Nitro and the dev proxies have no place in a test run.
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { "@": `${import.meta.dirname}/src` },
    dedupe: ["react", "react-dom", "@tanstack/react-router"],
  },
  test: {
    environment: "jsdom",
    include: ["test/**/*.test.{ts,tsx}"],
    setupFiles: ["test/setup.ts"],
    env: { VITE_API_URL: "http://api.test" },
  },
});
