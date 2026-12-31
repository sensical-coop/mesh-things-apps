#!/bin/bash
# Deploys one commit's web and docs images to staging or production, from the Deploy staging and
# Deploy production workflows. Install it once on each server, outside the checkout it updates,
# as the only command GitHub Actions' key may run:
#
#   install -m 755 scripts/deploy-apps.sh ~/bin/deploy-apps
#   # in ~/.ssh/authorized_keys, on one line, with staging or production:
#   command="/home/deploy/bin/deploy-apps production",restrict ssh-ed25519 AAAA... github-actions-production-apps
#
# The workflow passes the commit to deploy as its command. The checkout moves to that commit,
# so the compose files match the images. Once both apps answer, the commit and the images'
# digests are recorded as the last verified release; if they do not, that release goes back.
set -euo pipefail

SERVER="${1:-}"
SHA="${SSH_ORIGINAL_COMMAND:-${2:-}}"
if [[ ! "$SHA" =~ ^[0-9a-f]{40}$ ]]; then
  echo "Expected a full commit SHA, got: '$SHA'" >&2
  exit 2
fi

case "$SERVER" in
  staging)
    BRANCH=develop
    REPO="${APPS_REPO:-$HOME/meshtastic-things-apps}"
    SITE="${WEB_URL:-https://staging.things.sensical.es/}"
    TAG="$SHA"
    ;;
  production)
    BRANCH=main
    REPO="${APPS_REPO:-$HOME/mesh-things-apps}"
    SITE="${WEB_URL:-https://things.sensical.es/}"
    # The web image has the API's address built in, so production has images of its own.
    TAG="production-$SHA"
    ;;
  *)
    echo "Expected staging or production, got: '$SERVER'" >&2
    exit 2
    ;;
esac
WEB="ghcr.io/sensical-coop/mesh-things-apps-web"
DOCS="ghcr.io/sensical-coop/mesh-things-apps-docs"
# "<commit> <web image@digest> <docs image@digest>" of the last release whose check passed.
VERIFIED="$HOME/.deploy-$SERVER-web.verified"

# Manual Compose commands take the same lock, so a deploy never moves the checkout under them.
exec 9>"$HOME/.deploy-$SERVER-web.lock"
flock 9
cd "$REPO"

set_env() {
  if grep -q "^$1=" .env; then
    sed -i "s|^$1=.*|$1=$2|" .env
  else
    printf '\n%s=%s\n' "$1" "$2" >> .env
  fi
}

answers() {
  curl --fail --silent --show-error --connect-timeout 5 --max-time 15 \
    --retry 10 --retry-all-errors --retry-delay 3 --retry-max-time 90 -o /dev/null "$1"
}

# Checks a commit may be deployed and gets its images, without changing what runs.
prepare() {
  local commit=$1 web=$2 docs=$3
  # Without the image overlay, `up` leaves the old containers there and looks like a success.
  if ! grep -q '^COMPOSE_FILE=.*docker-compose\.image\.yml' .env; then
    echo "COMPOSE_FILE in .env leaves out docker-compose.image.yml" >&2
    return 1
  fi
  # A rollback to a commit already here does not depend on reaching GitHub.
  git cat-file -e "$commit^{commit}" 2>/dev/null || git fetch --quiet origin || return 1
  # The key deploys reviewed work only, whoever holds it.
  if ! git merge-base --is-ancestor "$commit" "origin/$BRANCH" 2>/dev/null; then
    echo "$commit is not on $BRANCH" >&2
    return 1
  fi
  # Earlier commits build their docs image, so they are deployed by hand.
  if ! git show "$commit:docker-compose.image.yml" 2>/dev/null | grep -q 'DOCS_IMAGE'; then
    echo "$commit has no published docs image; deploy it by hand" >&2
    return 1
  fi
  # One at a time: pulling images that share layers in parallel loses containerd's layer lease
  # on staging.
  docker pull --quiet "$web" >/dev/null || return 1
  docker pull --quiet "$docs" >/dev/null || return 1
}

# Moves the checkout to a commit and runs its images, then checks both apps answer.
run() {
  local commit=$1 web=$2 docs=$3
  git checkout --quiet --detach "$commit" || return 1
  set_env WEB_IMAGE "$web" || return 1
  set_env DOCS_IMAGE "$docs" || return 1
  docker compose up -d --no-deps --wait web docs || return 1
  answers "$SITE" && answers "${SITE%/}/docs/overview"
}

# Prints the digest an image can be pulled again by, or fails when it has none.
digest() {
  docker inspect --format '{{index .RepoDigests 0}}' "$1" | grep '@sha256:'
}

# Names the images running now, to go back to them when no release with both apps is recorded.
# They run with the new commit's compose files, as their own may not take published images.
running() {
  local app container
  for app in web docs; do
    container=$(docker ps -q --filter "label=com.docker.compose.service=$app" \
      --filter "label=com.docker.compose.project.working_dir=$PWD")
    [ -n "$container" ] || return 1
    docker tag "$(docker inspect --format '{{.Image}}' "$container")" "mesh-things-apps-$app:before-ci" || return 1
  done
  echo "$SHA mesh-things-apps-web:before-ci mesh-things-apps-docs:before-ci"
}

if ! prepare "$SHA" "$WEB:$TAG" "$DOCS:$TAG"; then
  echo "$SHA was not deployed; $SERVER runs what it ran before" >&2
  exit 1
fi

recorded=true
previous=$(cat "$VERIFIED" 2>/dev/null || true)
if [ "$(wc -w <<< "$previous")" -ne 3 ]; then
  recorded=false
  previous=$(running) || previous=""
fi
if run "$SHA" "$WEB:$TAG" "$DOCS:$TAG"; then
  if ! web=$(digest "$WEB:$TAG") || ! docs=$(digest "$DOCS:$TAG"); then
    echo "${SERVER^} runs $SHA, but its images have no digest, so it was not recorded" >&2
    exit 1
  fi
  echo "$SHA $web $docs" > "$VERIFIED.tmp"
  mv "$VERIFIED.tmp" "$VERIFIED"
  echo "${SERVER^} web and docs run $SHA"
  # Unused published images only; the last verified ones can be pulled again by their digests.
  docker image prune -af --filter "label=org.opencontainers.image.source=https://github.com/sensical-coop/mesh-things-apps" >/dev/null
  exit 0
fi

echo "${SERVER^} web and docs failed on $SHA" >&2
if [ -n "$previous" ]; then
  read -r prev_commit prev_web prev_docs <<< "$previous"
  # The images named by `running` are only on this server, so there is nothing to get.
  if { [ "$recorded" = false ] || prepare "$prev_commit" "$prev_web" "$prev_docs"; } &&
    run "$prev_commit" "$prev_web" "$prev_docs"; then
    echo "Back on $prev_web and $prev_docs" >&2
  else
    echo "Going back to $prev_commit failed too; $SERVER needs a look" >&2
  fi
else
  echo "There is no release to go back to; $SERVER needs a look" >&2
fi
exit 1
