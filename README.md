<div align="center">

<img src=".github/assets/mesh_things_logo.png" alt="Mesh Things logo" width="320"/>
<h1>Mesh Things Apps</h1>

[![PR checks](https://img.shields.io/github/actions/workflow/status/sensical-coop/mesh-things-apps/pr-checks.yml?label=checks&logo=github)](https://github.com/sensical-coop/mesh-things-apps/actions/workflows/pr-checks.yml)
[![License: AGPL-3.0](https://img.shields.io/badge/license-AGPL--3.0-blue)](LICENSE)
![Node](https://img.shields.io/badge/node-%3E%3D26-339933?logo=node.js&logoColor=white)
![Bun](https://img.shields.io/badge/Bun-1.5-14151A?logo=bun&logoColor=white)

</div>

<div align="center">
	<a href="https://github.com/sensical-coop/mesh-things">Backend</a>
	-
	<a href="https://things.sensical.es/docs">Documentation</a>
	-
	<a href="CONTRIBUTING.md">Contributing</a>
</div>

## Overview

This repository contains the frontend for Mesh Things, a platform for monitoring sensors that report over LoRa mesh networks. It works with [Meshtastic](https://meshtastic.org) nodes and with any LoRa mesh-based sensor that publishes telemetry through a Meshtastic gateway: environmental probes, power and battery monitors, air quality sensors, trackers.

Gateways forward the mesh traffic over MQTT. The [mesh-things](https://github.com/sensical-coop/mesh-things) backend decrypts, decodes and stores it. The apps in this repo turn it into a fleet you can manage: meshes, devices, live readings and history, data quality checks, alarms and exports.

It is a Bun + Turborepo monorepo:

| Package              | Purpose                                                                        |
| -------------------- | ------------------------------------------------------------------------------ |
| `apps/web`           | React dashboard (Vite, React 19, TanStack Router/Query). Console at `/console` |
| `apps/docs`          | Documentation site (TanStack Start + Fumadocs)                                 |
| `packages/contracts` | API client, types and Zod schemas generated from `docs/openapi.json`           |
| `packages/domain`    | Business rules and permissions, pure functions without React or Zod            |
| `packages/features`  | Features shared by more than one app (locale, brand)                           |
| `packages/ui`        | Design tokens and UI primitives; third-party kits in `src/vendor/<registry>`   |

### Get started

- 🔌 **[Local development](#local-development)** - Point the dashboard at a running backend.
- 🐳 **[Docker](#running-via-docker-locally)** - Run the web container locally.

## Local development

The web app runs against [mesh-things](https://github.com/sensical-coop/mesh-things), started on the same machine or reachable over the network.

Copy `apps/web/.env.example` to `apps/web/.env` and set:

```bash
VITE_API_URL=http://localhost      # or wherever your API is
```

Then:

```bash
bun install
bun run dev
```

The web app runs on `5173`. `bun run dev` reads `apps/web/.env` automatically, so changing
`VITE_API_URL` needs a restart. In Docker, the container reads it from the repo-root `.env` when it
starts: `docker compose up -d web` applies a change, with no rebuild.

### Remote API

```bash
bun run dev:remote
```

Runs web in Vite mode `remote`, so it also reads its `.env.remote`; docs runs as usual.
`apps/web/.env.remote` points the web app at the staging API (`API_PROXY_TARGET`) through a
`/remote-api` proxy on the dev server: the staging API neither allows `localhost` in CORS
nor sends its cookies to it. The proxy sends `API_PROXY_ORIGIN`, a web origin that API trusts:
change both when pointing at another API. Personal overrides go in `.env.remote.local` (gitignored).

### Running via Docker locally

The app will run on `5174` (note the port difference).

For development, add this to `.env` so `web` runs the Vite dev server on the mounted
source instead of the production image. Edits then reload in the browser, with no rebuild:

```bash
COMPOSE_FILE=docker-compose.yml:docker-compose.dev.yml
```

```bash
docker compose up -d web          # dev server, hot reload (with COMPOSE_FILE set)
docker compose logs -f web        # wait for "ready"
```

It uses the host's `node_modules`, so run `bun install` on the host first. Restart it
(`docker compose restart web`) only after changing `apps/web/.env` or dependencies.
Without `COMPOSE_FILE`, the same command builds and runs the production image; add
`--build` to pick up changes.

Don't run the full `docker compose up` locally, because `caddy` publishes host
ports `80`/`443`, which will collide if you already have your API's own Caddy (or anything
else) locally. `web` itself only publishes to `127.0.0.1`, on the port set in
`docker-compose.yml`, so it won't collide with other local services either.

## Scripts

Scripts need the `run`: `bun test` and `bun build` alone are Bun's own commands.

| Command                     | What it does                                                                           |
| --------------------------- | -------------------------------------------------------------------------------------- |
| `bun run dev`               | Web app and docs site                                                                  |
| `bun run dev:remote`        | Same, against the staging API (see [Remote API](#remote-api))                          |
| `bun run build`             | Build every app and package                                                            |
| `bun run typecheck`         | Type-check the workspace                                                               |
| `bun run lint`              | Stylelint, `bun fmt` check, `bun lint` and dead code (Knip)                            |
| `bun run fmt`               | Format with `bun fmt`                                                                  |
| `bun run doctor`            | React Doctor on what the branch changed against `origin/main`                          |
| `bun run test`              | Run the tests                                                                          |
| `bun run openapi:sync`      | Fetch the API schema and regenerate `packages/contracts`                               |
| `bun run shadcn add <item>` | Install a shadcn registry item (`@reui/x`, …) into `packages/ui/src/vendor/<registry>` |

## License

[AGPL-3.0](LICENSE).
