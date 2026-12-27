import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// Workers inherit it: dates and day counts must not depend on the machine running them.
process.env.TZ = "Europe/Madrid";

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
    // Node 25+ ships its own localStorage and warns on every worker; jsdom provides the one the tests use.
    execArgv: ["--no-experimental-webstorage"],
  },
});
