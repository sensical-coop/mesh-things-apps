# Instrucciones para agentes

pnpm + Turborepo. Las convenciones las hacen cumplir lint y tests: si fallan, el mensaje dice la regla.

Hecho = verde: `pnpm lint && pnpm typecheck && pnpm test && pnpm test:repo && pnpm --filter web check-messages`.

`pnpm dev:remote` usa la API de producción: no crees, cambies ni borres datos sin aprobación.

Una rama nueva por pull request, creada desde `develop` y abierta contra `develop` (`git switch -c <rama> origin/develop`); nunca un worktree. `main` solo recibe la pull request de release desde `develop`.
