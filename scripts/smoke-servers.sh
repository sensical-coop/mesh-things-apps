#!/usr/bin/env bash
# Boots the built web and docs servers the way the Docker images do, and fails unless each page serves the app
# shell and its first script. Both apps render on the client, so this proves boot, routing and assets, not content.
# Run after `bun run build`.
set -euo pipefail

PORT=3100 node apps/web/.output/server/index.mjs &
PORT=3101 node apps/docs/.output/server/index.mjs &
profile=$(mktemp -d)
trap 'rm -rf "$profile"; kill $(jobs -p) 2>/dev/null' EXIT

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

# Content only shows up in a browser, so Chrome opens one docs page. Its virtual time runs past the data requests.
chrome=$(command -v google-chrome || echo "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")
dom=$("$chrome" --headless --user-data-dir="$profile" --accept-lang=en-US --virtual-time-budget=10000 \
  --dump-dom http://localhost:3101/docs/concepts)
for part in 'id="mesh"' 'href="/docs/accounts"'; do
  [[ $dom == *"$part"* ]] || { echo "/docs/concepts: no $part in the page" >&2; exit 1; }
done
echo "web and docs servers answer, and a docs page renders"
