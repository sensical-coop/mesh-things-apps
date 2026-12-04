# Instrucciones para agentes

pnpm + Turborepo: `apps/web` (consola Vite + React 19), `apps/docs` (Fumadocs), `packages/{ui,domain,contracts,features}` (`@mtt/*`). Los límites entre paquetes y carpetas, los tokens de diseño, la copia en catálogos y el estilo de TypeScript los hacen cumplir los checks; un fallo de lint o de `test:repo` explica la regla.

## Hecho = verde

```sh
pnpm lint && pnpm typecheck && pnpm test && pnpm --filter web check-messages
```

Si cambias UI, también `pnpm build && pnpm --filter web check-bundle`.

## Lo que ningún check ve

- **Datos de producción.** `pnpm dev:remote` habla con la API desplegada: no crees, cambies ni borres nada sin aprobación. El navegador sirve para la revisión visual; el comportamiento lo prueban los tests.
- **Reutiliza antes de escribir.** Reglas de negocio y permisos: `packages/domain/src/<slice>/` (`authz/authz.ts`). Piezas de consola: `apps/web/src/components/` y `@mtt/ui` (`ListFrame`, `PanelFrame`, `DataTable`, `Kpi`, …). Copia el patrón de una página hermana antes de inventar uno.
- **Dónde va cada cosa.** `features/<name>/` (entidad: `repository.ts`, `queries.ts`, `model.ts`, `ui/`), `pages/<ruta>/` (`route.ts` + `page.tsx`, compone features), paths en `router/router.ts`. Decisiones y porqués: [docs/architecture.md](./docs/architecture.md).
- **UI.** Lee [DESIGN.md](./DESIGN.md) antes de tocar algo visual: gana a BoardUI y a shadcn. Copia en sentence case, en `en.json` y `es.json`.
- **Contrato.** `docs/openapi.json` y `packages/contracts/src/generated/` no se editan: `pnpm openapi:sync`.
- **Tests** de páginas en `apps/web/test/` con `renderApp(path)` y MSW.

## Git

Rama nueva por pull request con `git switch -c feat|fix|chore/<issue>-<slug>`, nunca un worktree ni `main`. Commits y pull requests: [CONTRIBUTING.md](./CONTRIBUTING.md).
