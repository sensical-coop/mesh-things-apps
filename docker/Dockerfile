# One image per app (APP=web or docs), built by Nitro's Node server. From repo root:
#   docker build -f docker/Dockerfile --build-arg APP=web --build-arg VITE_API_URL=http://localhost \
#     -t mtt-web-local .
#   docker run --rm -p 5174:80 mtt-web-local
FROM node:26-bookworm-slim AS build
ARG APP=web
WORKDIR /app
ENV NODE_OPTIONS=--max-old-space-size=2048
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json ./
# Node 25 and later ship without corepack, so pnpm comes from npm, pinned to packageManager.
RUN npm install -g "$(node -p "require('./package.json').packageManager.split('+')[0]")"
# `pnpm install` runs the root `prepare` script, which installs the git hooks and skips without git.
COPY scripts ./scripts
COPY apps/${APP} ./apps/${APP}
COPY packages ./packages
RUN pnpm install --frozen-lockfile
# Each app reads only its own: web the first two, docs the last.
ARG VITE_API_URL
ENV VITE_API_URL=$VITE_API_URL
ARG VITE_CSRF_COOKIE_NAME
ENV VITE_CSRF_COOKIE_NAME=$VITE_CSRF_COOKIE_NAME
ARG VITE_WEB_URL
ENV VITE_WEB_URL=$VITE_WEB_URL
RUN pnpm --filter ${APP} build

FROM node:26-alpine
ARG APP=web
WORKDIR /app
COPY --from=build /app/apps/${APP}/.output ./.output
ENV NODE_ENV=production
ENV PORT=80
ENV HOST=0.0.0.0
# Unprivileged; Docker lets any user bind low ports inside a container.
USER node
EXPOSE 80
CMD ["node", ".output/server/index.mjs"]
