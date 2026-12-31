# One image per app (APP=web or docs), built by Nitro's Node server. From repo root:
#   docker build -f docker/Dockerfile --build-arg APP=web -t mtt-web-local .
#   docker run --rm -p 5174:80 -e VITE_API_URL=http://localhost mtt-web-local
FROM node:26-bookworm-slim AS build
ARG APP=web
WORKDIR /app
ENV NODE_OPTIONS=--max-old-space-size=2048
COPY package.json bun.lock turbo.json ./
# The version in packageManager.
RUN npm install -g "$(node -p "require('./package.json').packageManager.split('+')[0]")"
COPY apps/${APP} ./apps/${APP}
COPY packages ./packages
# The `prepare` script reports that there is no Git repository for its hooks, and goes on.
RUN bun install --frozen-lockfile
RUN bun run --filter ${APP} build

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
