# Contributing

Thank you for helping with the Mesh Things apps. This guide covers how changes reach `develop`, staging and `main`: branches, commits, pull requests, the API contract, and the deploy notes every pull request carries. `bun run lint` and `bun run test:repo` enforce the code structure; a failure names the rule.

## Contributor License Agreement

Before your first pull request can be merged, you sign the [Contributor License Agreement](https://github.com/sensical-coop/mesh-things/blob/main/CLA.md), the same one as for the Mesh Things API. It lets Sensical distribute your contribution under the project's licence and under a commercial licence. The CLA check comments on your pull request with the sentence to reply with, and remembers your signature for later pull requests.

## Branches

Each pull request has its own branch, created from `develop` with `git switch -c` in this checkout, and opened against `develop`. Do not use worktrees or a second checkout. Name the branch after the issue it addresses: `feat/<issue>-<slug>`, or `fix/` and `chore/` when those fit better. Do not reuse a branch for another pull request.

`develop` is the default branch. Every merge into it deploys the web and docs apps to staging (see [Deploying](#deploying)). Once a change is checked on staging, a pull request from `develop` into `main` releases it; `main` accepts pull requests from `develop` only.

## Commits

Write each commit message as one line in the imperative, saying what the change does, for example `Copy the contract from the API's snapshot instead of editing it`. Commits carry no `Co-Authored-By` trailers or links to tools that helped write them; the `commit-msg` hook that `bun install` sets up rejects them.

## Before opening a pull request

The PR checks workflow runs the same steps you can run locally, with the Node version in `.nvmrc`. They need the Bun version in `packageManager` (`package.json`) or later: `bun upgrade`.

```sh
bun install
bun run lint
bun run typecheck
bun run test
bun run build
```

The Git hooks in `lefthook.yml` are installed by `bun install`. Skip them once with `LEFTHOOK=0 git commit`, and keep your own changes to them in `lefthook-local.yml`, which Git ignores. React Doctor runs as its own workflow on each pull request: it comments the issues the branch introduces and fails on new errors. `bun run doctor` runs the same scan locally.

## API contract

The contract is `docs/openapi.json`, a copy of the snapshot the API commits for its mesh-things package. It is never edited by hand. To bring in a new API version, sync it from the release tag on a branch of its own:

```sh
git switch -c chore/openapi-<version>
OPENAPI_REF=mesh-things-v<version> bun run openapi:sync
bun run typecheck
```

`bun run openapi:sync` copies the snapshot and regenerates `packages/contracts`. Fix any app code the new types break in the same pull request. Syncing from the tag keeps the contract in step with the API in production. When a feature needs an API change that is not released yet, pass the API branch as `OPENAPI_REF` instead, and say so in the pull request.

## Pull requests

Keep the description short. Say what changes and why, as a few bullet points if there are several parts, and link the issue it closes. If the pull request depends on an API pull request, say so on the last line, for example `Depends on sensical-coop/mesh-things#75.` Descriptions carry no attribution footers.

Request a CodeRabbit review by commenting `@coderabbitai review`. Address its notes, or reply on the thread when a note does not apply.

### Drafts

A draft pull request, or an issue labeled `draft` (its title starts with `[Draft]`), is not ready to ship. AI agents do not merge a draft pull request, and do not mark one ready for review. They also do not merge a pull request that closes or implements an issue labeled `draft`. Only a person takes work out of draft: they mark the pull request ready for review, or remove the `draft` label and the `[Draft]` prefix from the issue.

### Deploy comment

Production `.env` is not in the repository, so every pull request gets a comment with what the operator needs. Post it when you open the pull request, and update it if the pull request changes.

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

A merge into `develop` runs the Deploy staging workflow. It builds the web and docs images with the `staging` environment's variables, scans them with Trivy, publishes them to `ghcr.io/sensical-coop/mesh-things-apps-web` and `ghcr.io/sensical-coop/mesh-things-apps-docs` tagged with the commit, and deploys them with `scripts/deploy-apps.sh` on the server. The script moves the staging checkout to that commit, runs both images, checks that both apps answer, and goes back to the previous images if they do not.

To deploy an earlier commit again, run the workflow by hand from that commit, or on the server run `~/bin/deploy-apps staging <full commit SHA>`. Commits from before the docs image was published cannot be deployed this way.

The server runs its own copy of the script, so a change to it does not deploy itself. On staging, [infra](https://github.com/sensical-coop/infra) installs it and writes `.env`, so a change made on the server is lost. On production, the top of the script says how to install it. Before running Compose by hand, take the deploy lock (`flock ~/.deploy-staging-web.lock …`, or `~/.deploy-production-web.lock` on production), so that a deploy does not move the checkout halfway.

### Production

A release is a merge of `develop` into `main`. It runs the Deploy production workflow, which builds both images with production's addresses, scans them, and publishes them tagged `production-<commit>`. It then waits for an approval, in the workflow run on the Actions tab.

Before you approve it, deploy the API's release if the apps need it, and go through the deploy comments of every pull request in the release. Once it is approved, the script deploys both images as it does on staging.

To build on the server instead, take `docker-compose.image.yml` out of `COMPOSE_FILE` in `.env` and run `docker compose up -d --build` with the services in the table below. Put it back before the next deploy, which refuses to run without it.

The Caddyfile is mounted into the container, so a plain `up -d` does not pick up an edit to it. Recreating the container does.

| Change                                                                                | Rebuild                                                |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| `apps/web` or `packages/contracts`                                                    | `web`                                                  |
| `apps/docs`                                                                           | `docs`                                                 |
| `packages/ui`, `packages/features` or `packages/tsconfig`, which both apps build from | `web` and `docs`                                       |
| `docker/Dockerfile`                                                                   | `web` and `docs`                                       |
| The root workspace files (`package.json`, `bun.lock`, `turbo.json`)                   | `web` and `docs`                                       |
| `docker/Caddyfile`                                                                    | nothing: `docker compose up -d --force-recreate caddy` |
| `SITE_ADDRESS` in `.env`                                                              | nothing: `docker compose up -d caddy`                  |

> **Note**
> `VITE_API_URL` and `VITE_WEB_URL` are compiled into the bundles when the image is built. After changing one in `.env`, rebuild the image that uses it. Restarting the container has no effect.
