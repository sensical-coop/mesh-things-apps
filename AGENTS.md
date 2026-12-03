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
| **OA Design (lenguaje visual)** | [docs/oa-design.md](./docs/oa-design.md) | Open Analytics, compilado |
| **Skill OA** | `.cursor/skills/oa-design/` y `.agents/skills/oa-design/` | `.tmp/oa-design` |
| TypeScript | [docs/typescript-guidelines.md](./docs/typescript-guidelines.md) | MarsBased |
| React | [docs/react-guidelines.md](./docs/react-guidelines.md) | MarsBased |

Orden de verdad para **producto y HTTP**: architecture + ui-stories + OpenAPI. Login: cookie de sesión de la API + `/login` (email/password). El contrato es `docs/openapi.json`, copia del snapshot de la API: se trae con `pnpm openapi:sync`, nunca se edita a mano.

Orden de verdad para **UI**: OA Design (look) → BoardUI (nombres de token y primitivas) → shadcn / ReUI (piezas extra). Si un componente BoardUI choca con OA (p. ej. `rounded-3xl` vs squircle), gana OA: `oa-squircle` / `oa-squircle-inset`, pills en acciones, peso ≤ 500. Excepción: dentro de `/console` manda el look de consola descrito en *Diseño visual*.

**Mapa de ficheros** (chrome, `router/`, `pages/`, `features/`, dónde cae shadcn, ciclo Layout/Shell): [docs/architecture.md](./docs/architecture.md) — secciones *Features (web)* y *UI (`packages/ui`)*. No improvisar `app.tsx` / `shell.tsx` / `chrome/` / primitivas bajo `apps/web/src`.

## Monorepo (fase 1 de diseño ya montada)

pnpm + Turborepo. Scope npm `@mtt/*`.

| Pieza | Rol |
|---|---|
| `packages/tsconfig` | TS compartido |
| `packages/ui` | BoardUI + shadcn + ReUI + EvilCharts + mapcn. Destino de `pnpm shadcn`. Árbol en architecture. |
| `apps/web` | Vite + React 19. Landing y consola. Ver tabla siguiente. |
| `apps/docs` | TanStack Start + Fumadocs. Docs de producto en `apps/docs/content/docs`. La app se construye con base `/docs` (`/docs/overview`) y Caddy le pasa el `/docs` del sitio. El logo del header enlaza a `VITE_WEB_URL`. |
| `packages/contracts` | Orval + Zod 4.6 generado, y el formato de filtros de lista (`@mtt/contracts/list-filter`, `?campo=operador:v1\|v2`) que usa la web. Solo borde HTTP. |
| `packages/domain` | Vertical slices por entidad (sin Zod): `status.ts` con objetos `const`, reglas puras que consume la web. Sin barrels; imports relativos con extensión `.ts`. |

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

Web importa de `@mtt/domain` solo reglas puras (funciones, constantes, objetos `const` de status, tipos), desde `features/<name>/model.ts` o su `ui/`; nunca entidades ni puertos. Una regla de negocio vive una vez, en domain: la web no guarda copia. Primitivas **no** viven en `apps/web/src`. Zod 4.6 generado vive en `@mtt/contracts` (borde HTTP); el cliente en `@mtt/contracts/api`, solo desde `features/<name>/repository.ts`. No editar output de Orval (`pnpm openapi:generate`).

## Diseño visual

Look: **superficies blancas con esquinas de curvatura continua, sobre un escenario gris, un solo ink, un solo spring.** Tokens en `packages/ui/src/oa.css` (remap de nombres BoardUI). No copiar hex a `theme.css`. No pintar el dashboard gris de borde a borde: `body` blanco (`bg-background-full`); el gris (`background-secondary-default` / `--oa-stage`) va **dentro** de plates.

- Tipografía: Inter Tight variable (300–500) + Geist Mono. Utilidades compuestas BoardUI: `text-body-medium`, `text-title-2-medium`. Nunca `text-sm font-medium leading-5`. OA recorta semibold/bold a 500 en CSS.
- Color: tokens semánticos (`text-text-primary`, `bg-background-primary-default`, `border-separator-border`). Un acento `#ff495f` (`accent-500` / `--oa-primary`, el coral de [sensical.es](https://sensical.es)). Semánticos (éxito/error) en texto y puntos, no en fills de panel. Sin `dark:` de paleta cruda; `.dark` en `<html>`, persistido en `boardui:theme`.
- Forma: plates `oa-squircle` + `shadow-card`; acciones `rounded-full` / Button BoardUI. Elevación binaria: resting vs floating (`shadow-card` / `shadow-dropdown`).
- Motion: springs OA en `@mtt/ui/oa/springs`. Chrome no espera; datos con `.oa-arrive` o skeleton pixel-matched. `prefers-reduced-motion`.
- Copy: sentence case; el botón dice lo que ocurre. Ver `_copy.md` en el skill.
- Iconos BoardUI: `@remixicon/react` como referencia (`leadingIcon={RiAddLine}`), no como elemento.
- Clases: `cx` / `cn` de `@mtt/ui/utils` (o `@mtt/ui/utils/cx`).

### Consola (`/console`)

La consola copia el admin de taller (tema Fresh): el `Shell` monta `data-console-shell` y `styles.css` cambia, solo mientras está montado, a Figtree, títulos semibold (`text-title-2-semibold`) y grises Fresh. El coral sigue siendo el único acento; Geist Mono para código. Las páginas públicas (landing, login, terms, dpa) siguen en OA / Inter Tight.

- Navegación: rail lateral a toda altura (`ConsoleSidebar`), plegado a iconos por defecto, ⌘B / Ctrl+B o el asa del borde; en móvil, `Sheet`. Una página nueva de consola se añade en `use-console-nav.ts`.
- Breadcrumb: marca / sección / registro. Una página de detalle nombra su registro con `useBreadcrumbLabel(title)`.
- Contenido: tarjeta blanca con scroll propio (`#console-scroll`). Breadcrumb, página y footer van en una sola columna (`max-w-360` + `--page-gutter`) que pone el `Shell`: una página no fija su propio ancho. Una lista va en `ListFrame` (título, descripción, acción, toolbar de filtros y tabla en una sola plate). `ListFrame` es la plate de `PanelFrame` (título en blanco, panel de contenido gris) con el panel sin padding: la tabla va a ras dentro de él, y la cabecera de toda tabla lleva el gris del panel (`bg-background-secondary-default`).
- Tablas: `DataTable` con `meta: { icon: RiX }` en cada columna (cabecera con icono, filas alternas, paginación numerada) y `{...useDataTableLabels()}`. Una tabla a mano copia la cabecera de `DataTable`. Ninguna tabla flota con aire alrededor: una tabla que es una sección de una página de detalle va en `ListFrame heading="h2"` (`"h3"` si cuelga de una sección con su propio `h2`, como en la pestaña Tráfico de una malla); una tabla dentro de un panel con más contenido va en `TableCard`.
- Ejes (gridlines, 2026-12-03): en el rail, los iconos centran en una columna (28px desde el borde), las etiquetas empiezan en 44px y los títulos de sección en el borde de tinta de los iconos; logo y avatar (32px) centran en esa columna. En `PanelFrame`, título y acción comparten línea central, con o sin descripción. Las KPI de una fila alinean su contenido arriba. Comprobar con el skill `gridlines`.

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

CLI `openspec`. Comandos en `.cursor/commands/`. No crear `openspec/changes` a mano.

## Mantenimiento MarsBased

```bash
curl -fsSL "https://raw.githubusercontent.com/MarsBased/handbook/refs/heads/main/guides/typescript-guidelines.md" \
  -o docs/typescript-guidelines.md
curl -fsSL "https://raw.githubusercontent.com/MarsBased/handbook/refs/heads/main/guides/development/react-guidelines.md" \
  -o docs/react-guidelines.md
```
