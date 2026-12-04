# Instrucciones para agentes de código

Al trabajar en este repositorio en **TypeScript** y **React**, sigue las guías locales en `docs/`. Tienen prioridad sobre convenciones genéricas cuando entren en conflicto con el estilo del proyecto.

## Git: una rama por pull request, cero worktrees

Prohibido crear un worktree. `git worktree add` no se usa. Ni un checkout en `/tmp`, ni una carpeta hermana, ni un segundo directorio. Este repositorio tiene un solo directorio de trabajo, y el trabajo se hace aquí.

Cada pull request sale de una rama nueva, creada en este directorio con `git switch -c`. El nombre lleva el número de la issue: `feat/<issue>-<slug>` (`fix/` o `chore/` si toca). No reutilices una rama para otra pull request. No hagas el cambio en `main`. Si la rama ya existe, cámbiate a ella aquí. No abras otro checkout para saltarte eso.

## Commits y pull requests

Sigue [CONTRIBUTING.md](./CONTRIBUTING.md): mensajes de commit, descripción de la pull request y el comentario de despliegue. Además:

- Sin enlaces de sesión (`Claude-Session`, `claude.ai/code/...`) ni `Co-authored-by`, tampoco en los comentarios de la pull request.
- Los comentarios de la pull request son tan concisos como su descripción. No repitas detalles de implementación que ya están en el diff.

## Documentación de referencia

| Guía | Archivo | Origen |
|------|---------|--------|
| **Arquitectura monorepo** | [docs/architecture.md](./docs/architecture.md) | Este repo |
| **Roles y permisos** | [docs/roles.md](./docs/roles.md) | Este repo |
| **UI stories (fase 1)** | [docs/ui-stories.md](./docs/ui-stories.md) | Este repo |
| **Proyecto (dashboard / API)** | [docs/meshtastic-things-frontend-briefing.md](./docs/meshtastic-things-frontend-briefing.md) | Interno |
| **Sistema de diseño** | [DESIGN.md](./DESIGN.md) | Este repo, formato [DESIGN.md](https://github.com/google-labs-code/design.md) |
| TypeScript | [docs/typescript-guidelines.md](./docs/typescript-guidelines.md) | MarsBased |
| React | [docs/react-guidelines.md](./docs/react-guidelines.md) | MarsBased |

Orden de verdad para **producto y HTTP**: architecture + ui-stories + OpenAPI. Login: cookie de sesión de la API + `/login` (email/password). El contrato es `docs/openapi.json`, copia del snapshot de la API: se trae con `pnpm openapi:sync`, nunca se edita a mano.

Orden de verdad para **UI**: [DESIGN.md](./DESIGN.md) (look, tokens, reglas de consola) → BoardUI (nombres de token y primitivas) → shadcn / ReUI (piezas extra). Si un componente BoardUI choca con DESIGN.md (p. ej. `rounded-3xl` frente a `oa-squircle`), gana DESIGN.md.

**Mapa de ficheros** (chrome, `router/`, `pages/`, `features/`, dónde cae shadcn, ciclo Layout/Shell): [docs/architecture.md](./docs/architecture.md) — secciones *Features (web)* y *UI (`packages/ui`)*. No improvisar `app.tsx` / `shell.tsx` / `chrome/` / primitivas bajo `apps/web/src`.

## Monorepo (fase 1 de diseño ya montada)

pnpm + Turborepo. Scope npm `@mtt/*`.

| Pieza | Rol |
|---|---|
| `packages/tsconfig` | TS compartido |
| `packages/ui` | BoardUI + shadcn + ReUI + EvilCharts + mapcn, tokens y tema. Destino de `pnpm shadcn`. Frontera: no sabe nada de la app (ver *Cascada de paquetes*). Árbol en architecture. |
| `apps/web` | Vite + React 19. Landing y consola. Ver tabla siguiente. |
| `apps/docs` | TanStack Start + Fumadocs. Docs de producto en `apps/docs/content/docs`. La app se construye con base `/docs` (`/docs/overview`) y Caddy le pasa el `/docs` del sitio. El logo del header enlaza a `VITE_WEB_URL`. |
| `packages/contracts` | Orval + Zod 4.6 generado, y el formato de filtros de lista (`@mtt/contracts/list-filter`, `?campo=operador:v1\|v2`) que usa la web. Solo borde HTTP. |
| `packages/domain` | Vertical slices por entidad (sin Zod): `status.ts` con objetos `const`, reglas puras que consume la web. Sin barrels; imports relativos con extensión `.ts`. |
| `packages/features` | `@mtt/features`: features que usan dos apps o más (`locale`, `brand`). `src/<name>/` con la forma de `apps/web/src/features/<name>`. |

### Cascada de paquetes

Los imports solo bajan: app → `@mtt/features` → `@mtt/ui`, `@mtt/domain`, `@mtt/contracts`. Una app también importa directamente los tres de abajo. `pnpm lint` lo hace cumplir.

- **Ningún paquete importa de una app.** Quien decide qué se construye es la app.
- **`packages/ui` no importa ningún otro paquete `@mtt/*`**: solo npm y a sí mismo. Además no sabe nada de la app: ni idiomas ni catálogo de mensajes (los textos le llegan por props), ni estado de la URL, ni el formato de la API, ni la marca. Una pieza que necesita algo de eso no es de `ui`: va a la app o a `packages/features`.
- **`packages/domain` y `packages/contracts` tampoco importan ningún otro `@mtt/*`.** Domain, además, sin React ni Zod.
- **`packages/features/src/<name>/`** importa `ui`, `domain` y `contracts`, nunca una app. Misma forma que una feature de web (`repository.ts`, `queries.ts`, `model.ts`, `ui/`); solo `repository.ts` llama al cliente de la API. Imports relativos con extensión (`../locale.ts`), como domain.
- **Una feature sube a `packages/features` cuando la usa una segunda app (`web`, `docs`, `web-mobile`), no antes.** Mientras la use una sola, vive en esa app.

### `apps/web` — dónde va cada cosa

Detalle y árbol: [docs/architecture.md](./docs/architecture.md). Resumen:

| Sitio | Contenido |
|---|---|
| `src/main.tsx` | `<Layout router={router} queryClient={createQueryClient()} />`. El instance sale de `@/router/app-router`; el cache, de `lib/query-client.ts`. |
| `src/layout.tsx` | `Layout` (todos los providers: QueryClient, idioma, Intl, Tooltip, `RouterProvider`) y `Shell` (lazy: `components/console-shell.tsx` con auth + rail + breadcrumb + outlet + footer). Única excepción a un componente por fichero. |
| `src/footer.tsx` | Footer de consola, mismo nivel que `layout.tsx`. |
| `src/components/console-*.tsx` | Chrome de consola: `console-sidebar` (rail), `console-nav`, `console-breadcrumbs`, `console-prefs`, `console-profile-menu`. Páginas del rail en `hooks/use-console-nav.ts`. |
| `src/router/router.ts` | Paths + `href()`. Import `@/router`. |
| `src/router/app-router.tsx` | Árbol TanStack. No llamar al fichero `router.tsx` (choque Darwin con `router.ts`). |
| `src/components/` | Producto: `form/`, `kpi/`, `series/`, brand, flag, modal, … Un `.tsx` = un componente. |
| `src/lib/` | Helpers sin JSX (`format`, `page-heading`, `dialog-actions`). |
| `src/features/<name>/` | Entidades de negocio: `repository.ts`, opcional `queries.ts` (hooks de lectura) / `model.ts` / `ui/`. Sin rutas. |
| `src/pages/` | Rutas (`home`, `login`, `meshes`, `devices`, `blueprints`). `route.ts` + `page.tsx`; componen features. Leen con `features/<name>/queries.ts` y escriben desde `features/<name>/ui/` (o un hook `features/<name>/use-*.ts` compartido): no importan `repository` ni `@tanstack/react-query`. |
| `test/` | vitest. `*.test.ts` para models y helpers; `*.test.tsx` para páginas con `renderApp(path)` (jsdom + Testing Library) y MSW (`test/server.ts`) en lugar de la API. Prohibido `*.test.ts` bajo `src/`. |

Web importa de `@mtt/domain` solo reglas puras (funciones, constantes, objetos `const` de status, tipos), desde cualquier carpeta; nunca entidades ni puertos. Adaptar un DTO a la forma plana de domain se hace una vez, en la feature (`model.ts` o un helper suyo), y la página llama al adaptador; los permisos (`@mtt/domain/authz/*`) solo se importan desde `features/`. Una regla de negocio vive una vez, en domain: la web no guarda copia. Domain, ui y contracts no se importan entre sí (lint). Primitivas **no** viven en `apps/web/src`. Zod 4.6 generado vive en `@mtt/contracts` (borde HTTP); el cliente en `@mtt/contracts/api`, solo desde `features/<name>/repository.ts`. No editar output de Orval (`pnpm openapi:generate`).

## Diseño visual

Todo lo visual está en [DESIGN.md](./DESIGN.md): colores, tipografía, layout de la consola, elevación, formas, motion, copy, componentes (`PanelFrame`, `ListFrame`, `DataTable`, …) y lo que no se hace. Léelo antes de tocar UI. Si cambias un token en `packages/ui/src/oa.css` o `apps/web/src/styles.css`, actualiza DESIGN.md en la misma pull request y valida con `npx @google/design.md lint DESIGN.md`.

Instalar primitivas:

```bash
cd packages/ui
npx boardui@latest add <nombre>
```

Desde la raíz (`pnpm shadcn` = `--cwd apps/web`; el `components.json` de web apunta `ui` a `@mtt/ui`):

```bash
pnpm shadcn add button
pnpm shadcn add @reui/<nombre>
```

Primitivas: `packages/ui/src/components/{base,ui,reui,evilcharts}`. Piezas de app: `apps/web/src/components/` (un componente por fichero; excepción `layout.tsx`). Tests: `apps/web/test/`. Registries en ambos `components.json`: `@reui`, `@evilcharts`, `@mapcn`.

Docs BoardUI: [installation](https://www.boardui.com/installation).

## TypeScript

- Tipar desde el origen (OpenAPI / Zod generado).
- `type` frente a `interface` (salvo augmentación).
- Props con tipos nombrados exportados.
- Sin casts; Zod en el borde HTTP.
- Resolver `null`/`undefined` pronto.

## Ejecutar y validar el frontend

- El frontend se ejecuta y se valida siempre con `pnpm dev:remote`, contra la API desplegada. Son datos de producción: no crear, cambiar ni borrar nada sin aprobación del usuario.
- El comportamiento lo cubren los tests vitest; el navegador solo sirve para la revisión visual.

## React

- Funciones nombradas, hooks, TypeScript.
- Servidor como fuente de verdad vía Query cuando exista el cliente.
- Fase 1: login cookie de sesión. Sin register ni API keys.
- **Un componente por fichero.** Un `.tsx` exporta un componente. Prohibido barrels tipo `widgets.tsx`. Helpers sin UI → `src/lib/`. Excepción documentada: `src/layout.tsx` (`Layout` + `Shell`).

## OpenSpec

CLI `openspec`. No crear `openspec/changes` a mano.

## Mantenimiento MarsBased

```bash
curl -fsSL "https://raw.githubusercontent.com/MarsBased/handbook/refs/heads/main/guides/typescript-guidelines.md" \
  -o docs/typescript-guidelines.md
curl -fsSL "https://raw.githubusercontent.com/MarsBased/handbook/refs/heads/main/guides/development/react-guidelines.md" \
  -o docs/react-guidelines.md
```
