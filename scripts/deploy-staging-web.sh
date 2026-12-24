#!/bin/bash
# Deploys one web image to staging, from the Deploy staging workflow. Install it once, outside
# the checkout it updates, as the only command GitHub Actions' key may run:
#
#   install -m 755 scripts/deploy-staging-web.sh ~/bin/deploy-staging-web
#   # in ~/.ssh/authorized_keys, on one line:
#   command="/home/deploy/bin/deploy-staging-web",restrict ssh-ed25519 AAAA... github-actions-staging
#
# The workflow passes the commit to deploy as its command. The checkout moves to that commit,
# so the compose files match the image. Once the site answers, the commit and the image's
# digest are recorded as the last verified release; if it does not, that release goes back.
set -euo pipefail

SHA="${SSH_ORIGINAL_COMMAND:-${1:-}}"
if [[ ! "$SHA" =~ ^[0-9a-f]{40}$ ]]; then
  echo "Expected a full commit SHA, got: '$SHA'" >&2
  exit 2
fi

REPO="${APPS_REPO:-$HOME/meshtastic-things-apps}"
IMAGE="ghcr.io/sensical-coop/mesh-things-apps-web"
SITE="${STAGING_WEB_URL:-https://staging.things.sensical.es/}"
# "<commit> <image@digest>" of the last release whose site check passed.
VERIFIED="$HOME/.deploy-staging-web.verified"

# Manual Compose commands on staging take the same lock, so a deploy never moves the
# checkout under them.
exec 9>"$HOME/.deploy-staging-web.lock"
flock 9
cd "$REPO"

set_web_image() {
  if grep -q '^WEB_IMAGE=' .env; then
    sed -i "s|^WEB_IMAGE=.*|WEB_IMAGE=$1|" .env
  else
    printf '\nWEB_IMAGE=%s\n' "$1" >> .env
  fi
}

# Moves the checkout to a commit and runs an image, then checks the site answers.
run() {
  local commit=$1 image=$2
  # A rollback to a commit already here does not depend on reaching GitHub.
  git cat-file -e "$commit^{commit}" 2>/dev/null || git fetch --quiet origin || return 1
  # The key deploys reviewed work only, whoever holds it.
  if ! git merge-base --is-ancestor "$commit" origin/develop 2>/dev/null; then
    echo "$commit is not on develop" >&2
    return 1
  fi
  # Commits from before CI deploys have no image overlay, and Compose could not load them.
  if ! git cat-file -e "$commit:docker-compose.image.yml" 2>/dev/null; then
    echo "$commit predates CI deploys; deploy it by hand" >&2
    return 1
  fi
  git checkout --quiet --detach "$commit" || return 1
  set_web_image "$image" || return 1
  docker compose pull --quiet web || return 1
  docker compose up -d --no-deps --wait web || return 1
  curl --fail --silent --show-error --connect-timeout 5 --max-time 15 \
    --retry 10 --retry-all-errors --retry-delay 3 --retry-max-time 90 -o /dev/null "$SITE"
}

previous=$(cat "$VERIFIED" 2>/dev/null || true)
if run "$SHA" "$IMAGE:$SHA"; then
  digest=$(docker inspect --format '{{index .RepoDigests 0}}' "$IMAGE:$SHA")
  printf '%s %s\n' "$SHA" "$digest" > "$VERIFIED.tmp"
  mv "$VERIFIED.tmp" "$VERIFIED"
  echo "Staging web runs $SHA ($digest)"
  # Unused staging images only; the last verified one can be pulled again by its digest.
  docker image prune -af --filter "label=org.opencontainers.image.source=https://github.com/sensical-coop/mesh-things-apps" >/dev/null
  exit 0
fi

echo "Staging web failed on $SHA" >&2
if [ -n "$previous" ]; then
  read -r prev_commit prev_image <<< "$previous"
  if run "$prev_commit" "$prev_image"; then
    echo "Back on $prev_commit ($prev_image)" >&2
  else
    echo "Going back to $prev_commit failed too; staging web needs a look" >&2
  fi
fi
exit 1
