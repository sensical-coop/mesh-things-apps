#!/usr/bin/env bash
# Starts a web or docs image, as locked down as a server may run it, and fails unless it serves. The web's page must
# also have the API's address the container was given.
#   scripts/check-image.sh web|docs <image>
set -euo pipefail

app=$1
image=$2
if [[ $app == web ]]; then path=/; else path=/docs/overview; fi

# The quote must reach the page escaped.
container=$(docker run -d --read-only --cap-drop ALL -p 127.0.0.1::80 -e 'VITE_API_URL=https://api.example/"' "$image")
trap 'docker rm -f "$container" >/dev/null' EXIT

# Docker's port proxy accepts and then resets connections until Node listens, so every error is retried, not only
# refused connections.
page=$(curl --fail --silent --show-error --retry 15 --retry-all-errors --retry-delay 2 \
  "http://$(docker port "$container" 80/tcp)$path") || { docker logs "$container" >&2; exit 1; }

if [[ $app == web && $page != *'<meta name="api-url" content="https://api.example/&quot;"'* ]]; then
  echo "$image: the page does not have the API's address" >&2
  exit 1
fi
echo "$image serves $path"
