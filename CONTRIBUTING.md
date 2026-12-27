# Contributing

Thank you for helping with the Mesh Things apps. This guide covers how changes reach `develop`, staging and `main`: branches, commits, pull requests, the API contract, and the deploy notes every pull request carries. `pnpm lint` and `pnpm test:repo` enforce the code structure; a failure names the rule.

## Contributor License Agreement

Before your first pull request can be merged, you sign the [Contributor License Agreement](https://github.com/sensical-coop/mesh-things/blob/main/CLA.md), the same one as for the Mesh Things API. It lets Sensical distribute your contribution under the project's licence and under a commercial licence. The CLA check comments on your pull request with the sentence to reply with, and remembers your signature for later pull requests.

## Branches

Each pull request has its own branch, created from `develop` with `git switch -c` in this checkout, and opened against `develop`. Do not use worktrees or a second checkout. Name the branch after the issue it addresses: `feat/<issue>-<slug>`, or `fix/` and `chore/` when those fit better. Do not reuse a branch for another pull request.

`develop` is the default branch. Every merge into it deploys the web app to staging (see [Deploying](#deploying)). Once a change is checked on staging, a pull request from `develop` into `main` releases it; `main` accepts pull requests from `develop` only.

## Commits

Write each commit message as one line in the imperative, saying what the change does, for example `Copy the contract from the API's snapshot instead of editing it`. Commits carry no `Co-Authored-By` trailers or links to tools that helped write them; the `commit-msg` hook that `pnpm install` sets up rejects them.

## Before opening a pull request

The PR checks workflow runs the same steps you can run locally, with the Node version in `.nvmrc`. If you get pnpm from Corepack, it must be Corepack 0.34.5 or later (`npm install -g corepack@latest`): older versions cannot start pnpm 12.

```sh
pnpm install
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

The Git hooks in `lefthook.yml` are installed by `pnpm install`. Skip them once with `LEFTHOOK=0 git commit`, and keep your own changes to them in `lefthook-local.yml`, which Git ignores. React Doctor runs as its own workflow on each pull request: it comments the issues the branch introduces and fails on new errors. `pnpm doctor` runs the same scan locally.

## API contract

The contract is `docs/openapi.json`, a copy of the snapshot the API commits for its mesh-things package. It is never edited by hand. To bring in a new API version, sync it from the release tag on a branch of its own:

```sh
git switch -c chore/openapi-<version>
OPENAPI_REF=mesh-things-v<version> pnpm openapi:sync
pnpm typecheck
```

`pnpm openapi:sync` copies the snapshot and regenerates `packages/contracts`. Fix any app code the new types break in the same pull request. Syncing from the tag keeps the contract in step with the API in production. When a feature needs an API change that is not released yet, pass the API branch as `OPENAPI_REF` instead, and say so in the pull request.

## Pull requests

Keep the description short. Say what changes and why, as a few bullet points if there are several parts, and link the issue it closes. If the pull request depends on an API pull request, say so on the last line, for example `Depends on sensical-coop/mesh-things#75.` Descriptions carry no attribution footers.

Request a CodeRabbit review by commenting `@coderabbitai review`. Address its notes, or reply on the thread when a note does not apply.

### Drafts

A draft pull request, or an issue labeled `draft` (its title starts with `[Draft]`), is not ready to ship. AI agents do not merge a draft pull request, and do not mark one ready for review. They also do not merge a pull request that closes or implements an issue labeled `draft`. Only a person takes work out of draft: they mark the pull request ready for review, or remove the `draft` label and the `[Draft]` prefix from the issue.

### Deploy comment

Production `.env` is not in the repository, and deploys are run by hand, so every pull request gets a comment with what the operator needs. Post it when you open the pull request, and update it if the pull request changes.

````markdown
### .env

Variables to add, change or remove, or "Nothing to add, change or remove."

### Commands

One sentence on which images change and why, then the exact commands:

```
cd ~/meshtastic-things-apps
git pull
docker compose build <services>
docker compose up -d <services>
```

Check:

```
docker compose ps <services>   # healthy
```

Then a short check in the browser, if the change is visible there.
````

## Deploying

### Staging

A merge into `develop` runs the Deploy staging workflow. It builds the web image with the `staging` environment's variables, scans it with Trivy, publishes it to `ghcr.io/sensical-coop/mesh-things-apps-web` tagged with the commit, and deploys it with `scripts/deploy-staging-web.sh` on the server. The script moves the staging checkout to that commit, runs the image, checks that the site answers, and goes back to the previous image if it does not.

To deploy an earlier commit again, run the workflow by hand from that commit, or on the server run `~/bin/deploy-staging-web <full commit SHA>`. Commits from before CI deploys cannot be deployed this way. If a deploy fails its site check, the script goes back to the last release that passed it. The first CI deploy has no such release yet. If it fails, go back to building on the server: remove `docker-compose.image.yml` from `COMPOSE_FILE` in `.env`, then run `git checkout main && docker compose build web && docker compose up -d web`.

The docs app is still built on the server, in the checkout, which sits at the deployed commit. Take the deploy lock, so a web deploy does not move the checkout halfway:

```
flock ~/.deploy-staging-web.lock sh -c 'docker compose build docs && docker compose up -d docs'
```

### Production

The server builds its own images. Run the commands from the deploy comment in the repository checkout.

The Caddyfile is mounted into the container, so a plain `up -d` does not pick up an edit to it. Recreating the container does.

| Change                                                                                           | Rebuild                                                |
| ------------------------------------------------------------------------------------------------ | ------------------------------------------------------ |
| `apps/web` or `packages/contracts`                                                               | `web`                                                  |
| `apps/docs`                                                                                      | `docs`                                                 |
| `packages/ui`, `packages/features` or `packages/tsconfig`, which both apps build from            | `web` and `docs`                                       |
| `docker/Dockerfile`                                                                              | `web` and `docs`                                       |
| The root workspace files (`package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `turbo.json`) | `web` and `docs`                                       |
| `docker/Caddyfile`                                                                               | nothing: `docker compose up -d --force-recreate caddy` |
| `SITE_ADDRESS` in `.env`                                                                         | nothing: `docker compose up -d caddy`                  |

> **Note**
> `VITE_API_URL` and `VITE_WEB_URL` are compiled into the bundles when the image is built. After changing one in `.env`, rebuild the image that uses it. Restarting the container has no effect.
