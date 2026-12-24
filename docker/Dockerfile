# Frontend via Nitro Node server. From repo root:
# Local development:
#   docker build -f docker/Dockerfile --build-arg VITE_API_URL=http://localhost \
#     -t mtt-web-local .
#   docker run --rm -p 5174:80 mtt-web-local
FROM node:26-bookworm-slim AS build
WORKDIR /app
ENV NODE_OPTIONS=--max-old-space-size=2048
# Node 25 and later ship without corepack, so pnpm comes from npm, pinned to packageManager.
RUN npm install -g pnpm@12.30.1
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json ./
# `pnpm install` runs the root `prepare` script, which installs the git hooks and skips without git.
COPY scripts ./scripts
COPY apps/web ./apps/web
COPY packages ./packages
RUN pnpm install --frozen-lockfile
ARG VITE_API_URL
ENV VITE_API_URL=$VITE_API_URL
ARG VITE_CSRF_COOKIE_NAME
ENV VITE_CSRF_COOKIE_NAME=$VITE_CSRF_COOKIE_NAME
RUN pnpm --filter web build

FROM node:26-alpine
WORKDIR /app
COPY --from=build /app/apps/web/.output ./.output
ENV NODE_ENV=production
ENV PORT=80
ENV HOST=0.0.0.0
# Unprivileged; Docker lets any user bind low ports inside a container.
USER node
EXPOSE 80
CMD ["node", ".output/server/index.mjs"]
