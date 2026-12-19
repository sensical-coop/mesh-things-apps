#!/bin/bash
# Deploys one web image to staging, from the Deploy staging workflow. Install it once, outside
# the checkout it updates, as the only command GitHub Actions' key may run:
#
#   install -m 755 scripts/deploy-staging-web.sh ~/bin/deploy-staging-web
#   # in ~/.ssh/authorized_keys, on one line:
#   command="/home/deploy/bin/deploy-staging-web",restrict ssh-ed25519 AAAA... github-actions-staging
#
# The workflow passes the commit to deploy as its command. The checkout moves to that commit,
# so the compose files match the image. If the site does not answer afterwards, the previous
# image goes back.
set -euo pipefail

SHA="${SSH_ORIGINAL_COMMAND:-${1:-}}"
if [[ ! "$SHA" =~ ^[0-9a-f]{40}$ ]]; then
  echo "Expected a full commit SHA, got: '$SHA'" >&2
  exit 2
fi

REPO="${APPS_REPO:-$HOME/meshtastic-things-apps}"
IMAGE="ghcr.io/sensical-coop/mesh-things-apps-web"
SITE="${STAGING_WEB_URL:-https://staging.things.sensical.es/}"

exec 9>"$HOME/.deploy-staging-web.lock"
flock 9
cd "$REPO"

set_web_image() {
  if grep -q '^WEB_IMAGE=' .env; then
    sed -i "s|^WEB_IMAGE=.*|WEB_IMAGE=$1|" .env
  else
    printf 'WEB_IMAGE=%s\n' "$1" >> .env
  fi
}

run() {
  git fetch --quiet origin
  git checkout --quiet --detach "$1"
  set_web_image "$IMAGE:$1"
  docker compose pull --quiet web
  docker compose up -d --no-deps --wait web
  curl --fail --silent --show-error --retry 10 --retry-all-errors --retry-delay 3 -o /dev/null "$SITE"
}

previous=$(sed -n 's|^WEB_IMAGE=.*:\([0-9a-f]\{40\}\)$|\1|p' .env)
if run "$SHA"; then
  echo "Staging web runs $SHA"
  docker image prune -af --filter "label=org.opencontainers.image.source=https://github.com/sensical-coop/mesh-things-apps" >/dev/null
  exit 0
fi
echo "Staging web failed on $SHA" >&2
if [ -n "$previous" ] && [ "$previous" != "$SHA" ]; then
  run "$previous" && echo "Back on $previous" >&2
fi
exit 1
