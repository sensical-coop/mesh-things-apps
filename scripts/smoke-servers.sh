#!/usr/bin/env bash
# Boots the built web and docs servers the way the Docker images do, and fails unless each page serves the app
# shell and its first script. Both apps render on the client, so this proves boot, routing and assets, not content.
# Run after `bun run build`.
set -euo pipefail

PORT=3100 node apps/web/.output/server/index.mjs &
PORT=3101 node apps/docs/.output/server/index.mjs &
trap 'kill $(jobs -p) 2>/dev/null' EXIT

get() { curl --fail --silent --show-error --retry 20 --retry-connrefused --retry-delay 1 "$1"; }

check() {
  local html script
  html=$(get "$1")
  script=$(grep -o '<script type="module"[^>]* src="[^"]*"' <<<"$html" | head -1 | sed 's/.* src="//; s/"$//')
  [[ -n $script ]] || { echo "$1: no module script" >&2; return 1; }
  get "$(cut -d/ -f1-3 <<<"$1")$script" >/dev/null
}

for path in / /login /console; do check "http://localhost:3100$path"; done
check http://localhost:3101/docs/overview
echo "web and docs servers answer"
