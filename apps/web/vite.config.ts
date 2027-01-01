import { request } from "node:http";
import { request as httpsRequest } from "node:https";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig, loadEnv } from "vite";
import type { Plugin } from "vite";
// Relative, so the config bundle inlines them: Node can't import the package's .ts exports.
import { localeInitScript } from "../../packages/features/src/locale/locale.ts";
import { themeInitScript } from "../../packages/ui/src/theme.ts";

// Theme and language land on <html> before first paint, from the code that switches them later.
function initScripts(): Plugin {
  return {
    name: "init-scripts",
    transformIndexHtml: () =>
      [themeInitScript, localeInitScript].map((children) => ({ tag: "script", children, injectTo: "head" as const })),
  };
}

// Production serves /docs from the docs app through Caddy. In dev the same path is piped to
// the docs dev server here, ahead of Nitro, which would otherwise answer with the SPA.
function proxyDocs(target: string): Plugin {
  return {
    name: "proxy-docs",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url ?? "";
        if (url !== "/docs" && !url.startsWith("/docs/") && !url.startsWith("/docs?")) {
          return next();
        }
        const upstream = request(new URL(url, target), { method: req.method, headers: req.headers }, (response) => {
          res.writeHead(response.statusCode ?? 502, response.headers);
          response.pipe(res);
        });
        upstream.on("error", next);
        req.pipe(upstream);
      });
    },
  };
}

// `bun run dev:remote` (.env.remote: API_PROXY_TARGET + VITE_API_URL=/remote-api) runs against a deployed
// API. The browser stays on one origin, so the API's SameSite=Lax cookies and CORS allowlist don't need
// to know about localhost. A middleware like proxyDocs, since server.proxy runs after Nitro's SPA fallback.
function proxyRemoteApi(): Plugin {
  return {
    name: "proxy-remote-api",
    configureServer(server) {
      const env = loadEnv(server.config.mode, server.config.envDir || process.cwd(), "");
      const target = env.API_PROXY_TARGET;
      if (!target) {
        return;
      }
      const { origin, host, hostname, port, protocol } = new URL(target);
      const webOrigin = env.API_PROXY_ORIGIN || origin;
      const send = protocol === "https:" ? httpsRequest : request;
      // connect strips the /remote-api mount from req.url
      server.middlewares.use("/remote-api", (req, res, next) => {
        // Django's CSRF check trusts the deployed web's origin. The API's own only passes if it knows it is behind TLS.
        const headers = { ...req.headers, host, origin: webOrigin, referer: `${webOrigin}/` };
        // A path, never a URL: `new URL("//evil.example/x", origin)` would leave the target host.
        const options = { protocol, hostname, port, path: req.url, method: req.method, headers };
        const upstream = send(options, (response) => {
          // Session and CSRF cookies come scoped to the API's domain (e.g. .sensical.es); keep them on localhost.
          const cookies = response.headers["set-cookie"];
          if (cookies) {
            response.headers["set-cookie"] = cookies.map((c) => c.replace(/;\s*domain=[^;]*/i, ""));
          }
          res.writeHead(response.statusCode ?? 502, response.headers);
          response.pipe(res);
        });
        upstream.on("error", next);
        req.pipe(upstream);
      });
    },
  };
}

export default defineConfig({
  nitro: {
    // ponytail: Nitro does not scan routes until serverDir is set.
    serverDir: "server",
  },
  server: {
    port: 5173,
  },
  resolve: {
    alias: {
      "@": `${import.meta.dirname}/src`,
    },
    dedupe: ["react", "react-dom", "@tanstack/react-router"],
  },
  build: {
    // scripts/check-bundle.ts reads it to measure what a cold visit downloads.
    manifest: true,
    // Inlined, a small font subset (Cyrillic, Vietnamese) reaches every visitor in the CSS instead of who needs it.
    assetsInlineLimit: (file) => (/\.woff2?$/.test(file) ? false : undefined),
  },
  // MapLibre starts its worker as a module worker, from the app's own bundle.
  worker: { format: "es" },
  // ponytail: SPA + Nitro node_server, not TanStack Start. Start if we need SSR/server fns.
  // The dev compose overlay runs the docs server in another container.
  plugins: [
    proxyDocs(process.env.DOCS_DEV_URL ?? "http://localhost:5175"),
    proxyRemoteApi(),
    nitro(),
    react(),
    tailwindcss(),
    initScripts(),
  ],
});
