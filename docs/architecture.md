# Arquitectura — Mesh Things apps

Monorepo (Turborepo + pnpm) para un dashboard Vite sobre la **Mesh Things API**. Su OpenAPI, copiado del repo de la API, es la fuente de verdad del hilo HTTP. La lógica de negocio no vive en React.

Esto **anula** el “no generar Zod al inicio” del briefing frontend: la web usa schemas Zod **generados** por Orval.

---

## Piezas

```
mesh-things (snapshot) --> docs/openapi.json --> packages/contracts (Orval)
apps/web, apps/docs --> packages/features --> packages/ui + packages/contracts + packages/domain
apps/web --> packages/ui + packages/contracts + packages/domain (solo reglas puras)
```

| Package / app | Qué es | Qué no es |
|---|---|---|
| `packages/contracts` | Output de Orval: cliente fetch (`apiFetch`), tipos, **Zod** por componente, `get*QueryOptions` / `get*MutationOptions`. | Código a mano. Se regenera con `pnpm openapi:sync`. |
| `packages/domain` | Vertical slices por entidad (lista en [Domain](#domain-vertical-slicing)). Reglas puras, constantes y status que consume la web. Como `@torqo/domain` en taller. | Tipos generados. No fetch. No React. No `process.env`. |
| `apps/web` | Vite + React + TanStack. Chrome de consola (`layout` + `components/console-*`), `router/`, `pages/`, `features/`, `components/` de app, `lib/`. Tests en `test/`. | Primitivas shadcn/BoardUI/ReUI/EvilCharts. Reglas de negocio propias: las importa de `@mtt/domain`. |
| `packages/ui` | Tokens OA/BoardUI y **todas** las primitivas instaladas (BoardUI, shadcn, ReUI, EvilCharts, mapcn). Destino del CLI `pnpm shadcn`. | Páginas, fetch, features, chrome de consola. |
| `packages/features` | `@mtt/features`: lo que usan dos apps o más, en `src/<name>/` con la forma de una feature de web (`repository.ts`, `queries.ts`, `model.ts`, `ui/`). Hoy `locale` (idioma, `LanguageSwitcher`) y `brand` (`BrandMark`). | Lo que usa una sola app: vive en esa app hasta que la use una segunda. |

`packages/tsconfig` compartido, mismo patrón que taller.

---

## Dirección de dependencias

```
web, docs  -->  features, ui, contracts, domain (funciones puras, constantes, status)
features   -->  ui, contracts, domain (nunca una app; entre sí, imports relativos)
domain     -->  (ningún otro paquete; sin React ni Zod)
ui         -->  (React, tokens; ningún otro paquete @mtt; nada de la app: ni idiomas, ni mensajes, ni URL, ni API, ni marca)
contracts  -->  (solo runtime generado: fetch client, zod, formato de list-filter; ningún otro paquete @mtt)
```

ESLint (`no-restricted-imports` en `eslint.config.mjs`) hace cumplir esta cascada: un paquete que importa otro `@mtt/*` fuera de su flecha no pasa `pnpm lint`.

Domain lo consume solo la web: reglas puras, sin puertos ni entidades. La web importa de `packages/domain` funciones, constantes, objetos `const` de status y tipos de firma plana (permisos, validaciones, estados derivados), desde cualquier carpeta: una constante o una función sobre primitivas (`formatUnit`, `isSilent`, `OperatorRequestStatus`) no necesita intermediario. Nunca entidades (clases) ni puertos de repositorio.

Lo que no se repite es la **adaptación**: los DTO son los tipos generados de `@mtt/contracts`, y construir con un DTO la forma plana que pide domain se hace una vez, en la feature (`features/<name>/model.ts` o un helper de la feature). La página llama a ese adaptador: `isOperator(me)` y `principalOf(me)` en `features/auth/principal.ts`, `canEditBlueprint(me, row)`, `grantTermsStanding(row, version)`, `isDeletionOverdue(row, now)`. Los permisos (`@mtt/domain/authz/*`) siempre necesitan el `Principal`, así que fuera de `features/` el lint no deja importarlos. Una regla vive una vez, en domain; la web no guarda copia.

---

## Features (web)

Cada entidad de negocio vive en `features/<name>/`. Las rutas viven en `apps/web/src/pages/` y solo componen features (`queries`, `model`, `ui/`). El HTTP generado no se llama desde las páginas: sale del `repository` de la feature. Las páginas leen con los hooks de `features/<name>/queries.ts` y escriben a través de componentes de `features/<name>/ui/`; no importan el `repository` ni `@tanstack/react-query`.

| Feature | Web |
|---|---|
| `auth` | `repository` + `queries` + `session` + `ui/` (forms de login, alta, reset, perfil) |
| `mesh` | `repository` + `queries` + `model` + `ui/` |
| `device` | `repository` + `queries` + `model` + `ui/` badges |
| `readings` | `repository` + `queries` (lo consume device) |
| `blueprint` | `repository` + `queries` + `model` + `ui/` (editor de versiones) |
| `postprocessing` | `repository` + `model` + `ui/` (panel del device) |
| `algorithm` | — (vía `blueprint/repository`) |
| `measurement` | — |

### Cliente (`apps/web`) — mapa de ficheros

Alias Vite `@` → `apps/web/src`. Import de primitivas: `@mtt/ui/…`, nunca copiar el registry a `src/`.

```
apps/web/
  components.json          # CLI shadcn: ui → @mtt/ui/components/ui (escribe en packages/ui)
  src/
    main.tsx               # <Layout router={router} queryClient={createQueryClient()} />
    styles.css             # Tailwind; @source de @mtt/ui
    layout.tsx             # Layout (QueryClient, idioma, Intl, Tooltip, RouterProvider) + Shell (consola, lazy → components/console-shell.tsx)
    footer.tsx
    router/
      router.ts            # paths + href()
      app-router.tsx       # createRoute / createRouter
      index.ts             # reexporta routes, href  (no el instance)
    components/            # piezas de producto, no primitivas
      form/                # form-field, form-number, form-select, form-checkbox
      kpi/                 # kpi + helpers kpi-icon.ts, kpi-shell.ts
      series/              # series-plot, sparkline, fill-gaps.ts
      charts/              # share-donut, series-colors.ts
      map/                 # map-fit, map-legend, state-pin
      smart-filter-toolbar.tsx  # filtros de lista; estado en la URL con hooks/use-smart-filters.ts
      flag.tsx
      modal.tsx
      skeleton-rows.tsx
      status-copy.tsx
    lib/                   # sin JSX
      filter-url.ts        # filtros ↔ query string (nuqs); el formato lo pone @mtt/contracts/list-filter
      format.ts
      time.ts              # parseWindowMs, días UTC
      query-client.ts      # createQueryClient: defaults y refresco tras mutación
      api-errors.ts        # errores DRF → mensajes
      page-heading.ts
      dialog-actions.ts
    features/<name>/
      repository.ts
      model.ts             # opcional; presentación
      ui/                  # opcional; badges de la feature
    pages/
      home/                # landing pública
      login/
      meshes/list|detail
      devices/list|detail
      blueprints/list|detail
        # cada carpeta de ruta: route.ts + page.tsx
  test/                    # *.test.ts(x) — vitest + jsdom + Testing Library + MSW
```

Arranque (para no ciclar `layout` ↔ `app-router`):

1. `app-router.tsx` importa `Shell` desde `@/layout` y exporta `router`.
2. `main.tsx` importa `router` y lo pasa a `Layout`.
3. `Layout` **no** importa el instance del router.

| Pieza | Dónde | Qué hace |
|---|---|---|
| Paths | `src/router/router.ts` | `Object.freeze` de rutas absolutas y `consoleChild`. `href(path, params)` sustituye `$param`. Nadie pega `"/console/…"` en JSX. Import de paths: `@/router`. |
| Árbol | `src/router/app-router.tsx` | `createRootRoute` → landing `/`, login `/login`, consola `/console` (`Shell`) + hijos. El fichero se llama `app-router.tsx` **a propósito**: Darwin no admite `router.ts` y `router.tsx` en el mismo directorio. |
| Instance | `export const router` en `app-router.tsx` | Solo `main.tsx` lo monta. `index.ts` no lo reexporta. |
| Layout | `src/layout.tsx` | `Layout` = proveedores (`QueryClientProvider`, idioma + `IntlProvider`, `TooltipProvider`) + `RouterProvider` (props `router`, `queryClient`). `Shell` = `lazyRouteComponent` de `ConsoleShell` (`src/components/console-shell.tsx`): auth gate (`useMeQuery`) + `ConsoleSidebar` (rail; `Sheet` en móvil) + una columna de ancho único (`max-w-360`) con `ConsoleBreadcrumbs`, `main#main-content` con `<Outlet />` y `Footer`. Va en su propio chunk para que las páginas públicas pinten sin la consola ni el cliente de la API. Las páginas no fijan ancho. Única excepción a “un componente por fichero”. |
| Chrome de consola | `src/components/console-*.tsx`, `src/hooks/use-console-nav.ts`, `src/hooks/use-breadcrumb-label.ts` | Rail, navegación, breadcrumb, preferencias y cuenta. El look (Figtree, grises Fresh) cuelga de `data-console-shell` en `styles.css`. No hay carpeta `chrome/`. |
| Brand | `@mtt/features/brand/ui/brand-mark` | `BrandMark`, compartido con docs. |
| KPI / series | `src/components/kpi/`, `src/components/series/` | Un componente por `.tsx`. Helpers sin UI en `.ts` junto al KPI. |
| Forms de app | `src/components/form/` | Wrappers de producto. Inputs shadcn en `@mtt/ui`. |
| Format | `src/lib/format.ts` | Fechas, duraciones, números. |
| Cache | `src/lib/query-client.ts` | Toda mutación que acaba bien invalida la cache entera (`MutationCache.onSettled`), después de su propio `onSuccess`: un diálogo no invalida claves a mano. Excepciones: login/signup esperan `useRefreshMe` antes de navegar. |
| Shader login | `src/pages/login/shader-backdrop.tsx` | Cinta WebGL detrás de la tarjeta. **No** es `DialogOverlay` (`@mtt/ui/components/ui/dialog`). |
| Feature HTTP | `src/features/<name>/repository.ts` | Único sitio de esa feature que importa `@mtt/contracts/query` (y SDK auth). |
| Presentación | `src/features/<name>/model.ts` | Títulos, etiquetas, orden de pintado. Adapta el DTO y llama a las reglas de `@mtt/domain`. Sin fetch. |
| UI de feature | `src/features/<name>/ui/` | Solo si se reutiliza en varias rutas (badges de device). Piezas de una sola página van junto a `page.tsx`, y también lo que compone varias features (p. ej. `pages/devices/detail/channel-actions-menu.tsx`): una feature no importa la `ui/` de otra que la importe a ella. |
| Página | `src/pages/<ruta>/` | Mismo nivel que `features/`. `home/`, `login/`, `meshes/`, `devices/`, `blueprints/`. `route.ts` + `page.tsx`. Extra de detalle (p. ej. `chart-range.ts`) vive en esa carpeta. La landing no es una feature. |
| Carga | `route.ts`, `src/router/app-router.tsx`, `src/lib/messages.ts`, `scripts/check-bundle.ts` | Cada `route.ts` carga su `page.tsx` con `lazyRouteComponent`: un chunk por página. El `Shell` de la consola y el guard de rol (`guardedPage`) también son lazy: la entrada en frío no trae `@mtt/contracts/api` ni Zod de los modelos. El router precarga esos chunks al pasar el ratón, enfocar o tocar un link (`defaultPreload: "intent"`); los datos siguen en React Query. Lo que solo se ve dentro de un popover (el calendario del rango de un device) va con `React.lazy` y se precarga al pasar por su trigger. Solo baja el catálogo del idioma activo (`loadMessages`, `LocaleProvider`). MapLibre baja cuando se monta el primer `Map` de `@mtt/ui`, no con la página. `pnpm --filter web check-bundle`, tras `build`, falla en CI si la entrada en frío o una ruta pasa su presupuesto (Brotli). |
| Tests | `apps/web/test/` | Modelos puros (`*.test.ts`) y páginas enteras con `renderApp(path)` contra MSW (`*.test.tsx`). Fixtures en `fixtures-data.ts`. Importan `../src/…`. |

**Un componente por fichero.** Un `.tsx` de app exporta **un** componente React. Tipos y helpers de ese componente pueden ir al mismo fichero; un segundo componente va a otro archivo. Helpers sin JSX → `src/lib/` (o un `.ts` colocalizado si solo lo usa esa carpeta).

Excepción: `layout.tsx` exporta `Layout` y `Shell` (eran `app.tsx` + `shell.tsx`). No reintroducir `app.tsx`, `shell.tsx`, `widgets.tsx`, `form-fields.tsx`, ni `chrome/`.

---

## Contratos (Orval + Zod 4.6)

El OpenAPI de la API es el contrato. Zod **no se escribe a mano** para shapes OpenAPI. Vive en un solo sitio y se usa **solo en el borde HTTP**.

| Dónde | Qué hay |
|---|---|
| `docs/openapi.json` | Copia del snapshot que genera la API (`server/mesh_things/src/mesh_things/client/openapi.json` en mesh-things). No editar: `pnpm openapi:sync` lo trae y regenera el cliente. |
| `packages/contracts/src/generated/` | Output Orval: `api.ts` (cliente + TanStack Query) y `model.zod.ts`. No editar. |
| `@mtt/contracts` | Schema Zod y tipo con el nombre del componente (`MeshCreateRequest`, `DeviceRead`, …). Un body distinto de la respuesta tiene su `<Nombre>Request`. |
| `@mtt/contracts/api` | Funciones fetch, `get*QueryOptions`, `get*QueryKey`, `get*MutationOptions`. Solo en `features/<name>/repository.ts`. |
| `@mtt/contracts/runtime` | `apiFetch`, el mutator de Orval: base URL (`VITE_API_URL`), cookie, cabecera CSRF (pide `/owners/csrf-cookie` antes de la primera petición no segura si falta la cookie), `parse` de la respuesta, error DRF con `status`. |
| `apps/web` forms | `safeParse` del schema del body |
| `packages/domain` | Nada de Zod. Funciones sobre formas planas; el `model.ts` de la web adapta el DTO |

Runtime: **Zod 4.6** (`zod@^4.6.5` en `@mtt/contracts`). Sincronizar: `pnpm openapi:sync` (rama de la API con `OPENAPI_REF`; por defecto la de `packages/contracts/scripts/sync-openapi.ts`). Solo regenerar sin descargar: `pnpm openapi:generate`.

Qué usar de 4.6 en este repo (y qué no):

| Feature 4.6 | En el borde MTT |
|---|---|
| `safeParse` + issues | **Sí.** Los forms necesitan mensajes. El error map es **lazy**: leer `result.error` en el mismo tick que el parse, no después de un `z.config()`. |
| `parse` de la respuesta en `apiFetch` | **Sí.** Hay que devolver el output tipado, no un boolean. |
| `.validate()` | **No** en forms/SDK. No construye issues ni output. Solo si algún día hace falta un gate “¿es JSON válido?” sin enseñar errores. |
| `z.compile()` / `z.withParser()` | **No** hasta CSP (`new Function`) o coste medido. Orval no emite parsers compilados. |
| `z.fromJSONSchema()` | **No.** Duplicaría Orval. Si el YAML gana `minProperties` / `uniqueItems` / `contains`, regenerar; Orval los traduce. |
| `z.iban()`, `@zod/mini` | **No.** El OpenAPI no tiene IBANs; Mini no es lo que emite Orval. |
| `z.email()` / `z.url()` | Gratis en schemas ya generados (`Owner*`, `vocabulary_uri`). 4.6 rechaza URLs inválidas más barato y el patrón de email deja de usar lookaheads. |

Evolución, en este orden:

1. Cambia la API (y su snapshot) → `pnpm openapi:sync`. La web sigue importando los mismos schemas.
2. Constraint extra (max length, uuid, enum) → en la API, no `.refine()` a mano encima del gen.
3. Invariante de negocio (PSK, disallow antes de mover) → `packages/domain`, no Zod.
4. Cuando los POST dejen de ser dos formularios y haya TanStack Form: el schema sigue siendo el `*Request` generado.
5. Compilar schemas (`z.compile`) solo si el cliente parsea payloads grandes (series de lecturas) y un profiler lo pide. Entonces un wrapper **fuera** de `generated/`, no parcheando el gen.

Config Orval (`packages/contracts/orval.config.ts`):

- `client: "react-query"`, `httpClient: "fetch"`, mutator `apiFetch` de `src/api-runtime.ts`
- `fetch.runtimeValidation`: la respuesta se valida con el Zod generado
- Transformer `splitRequestSchemas`: drf-spectacular mezcla request y response en un componente (`readOnly` / `writeOnly`); el body distinto sale como `<Nombre>Request`

Nadie reexporta tipos a mano “porque el gen es feo”. Si el YAML cambia: regenerar, no parchear `packages/contracts`.

Uso en web:

- Lecturas: hooks en `features/<name>/queries.ts` (`useMeshesQuery`, `useMeshQuery(id)`), que envuelven las `get*QueryOptions` del repository de la feature
- Mutaciones: dentro de `features/<name>/ui/` (o un hook `features/<name>/use-*.ts` cuando lo comparten varias pantallas, como `useLogout`), `...meshRepository.create()` + invalidar query keys del mismo repository
- Forms: `MeshCreateRequest` / `DeviceCreateRequest` con `safeParse` (hoy); el mismo schema si pasa a TanStack Form

---

## Domain (vertical slicing)

Un slice = carpeta `src/<slice>/`. Export en `package.json` por slice (`./mesh/*`, `./device/*`, …), como taller. Sin barrels: se importa el fichero (`@mtt/domain/export/Export`). Dentro de domain, los imports relativos llevan extensión `.ts`. Domain solo guarda reglas que la web usa: sin puertos ni entidades sin consumidor.

Por slice:

- `<Entity>.ts`: reglas puras (validaciones, transiciones, permisos derivados)
- `status.ts`: status y motivos como objeto `const` + tipo del mismo nombre (`ExportStatus.Ready`). El literal solo aparece en la definición
- Reglas grandes en su propio fichero (`blueprint/validateVersion.ts`)
- El reloj entra como `now`; nada de `process.env`
- Tests vitest en `tests/<slice>/`

| Slice | Ficheros | Reglas |
|---|---|---|
| `authz` | `authz.ts` | `Principal`, `roleFromFlags`, permisos de lectura y escritura por entidad |
| `mesh` | `protocol.ts`, `psk.ts` | Versiones de protocolo elegibles y desajuste; discovery que pide operador |
| `device` | `Coordinate.ts`, `NodeId.ts` | Parseo y validación de coordenadas; formato y parseo de node id |
| `source` | `Source.ts`, `status.ts` | `host:port`, topic plano, blocklist |
| `sink` | `Sink.ts` | Streams en orden canónico, al menos uno |
| `measurement` | `detectors.ts` | `valid_min`/`valid_max` juntos |
| `blueprint` | `Blueprint.ts`, `refs.ts`, `validateVersion.ts` | Nombre y prefijo, refs `slot:`/`step:`, validación de versión (copia de `postprocessing.py` del backend) |
| `postprocessing` | `status.ts` | Status de backfill |
| `algorithm` | `Algorithm.ts` | Parámetros de calibración y de configuración del catálogo |
| `terms` | `Terms.ts`, `status.ts` | Vigencia (`termsStanding`), tipos y locales |
| `data-deletion` | `DataDeletion.ts`, `status.ts` | Vencida, filtro de status |
| `operator-request` | `status.ts` | Status y decisiones |
| `owner` | `password.ts`, `verification.ts` | Longitud mínima de contraseña, cooldown de reenvío |
| `export` | `Export.ts`, `status.ts` | Rango y límite de días, exportación activa, formatos |
| `shared` | `silence.ts` | Silencio de un device |

Owner de fase 1: slice `authz` (`role`: owner / staff / superuser). Flags OpenAPI `is_superuser` / `is_staff` se derivan del rol. La sesión es la cookie de Django (`POST /owners/login`).

---

## RBAC

Matriz: [roles.md](./roles.md). Código: `packages/domain/src/authz/authz.ts`.

Login web: `/login` (shader OA + Frame), email/password. No OAuth ni magic link.

---

## UI (`packages/ui`)

Un paquete. **No** hay `apps/web/src/components/{ui,reui,evilcharts}`: esas carpetas son el registry y viven aquí. La app envuelve (form, kpi, series, modal), no reinstala. `ui` es una frontera: no importa ningún otro paquete `@mtt` ni sabe nada de la app (idiomas, mensajes, URL, API, marca); los textos le llegan por props.

```
packages/ui/src/
  boardui/                 # CSS BoardUI (tokens)
  oa.css                   # remap OA
  oa/springs.ts
  theme.ts
  utils.ts                 # cn / cx  →  @mtt/ui/utils
  utils/                   # cx, dismiss-on-outside-press
  hooks/                   # use-mobile, use-theme
  components/
    base/                  # BoardUI (npx boardui add)
    ui/                    # shadcn (button, dialog, map, …)
    reui/                  # frame, filters, cascader, date-selector, number-field
    evilcharts/            # charts/ + ui/
    data-table.tsx
```

`package.json` de `@mtt/ui` exporta por segmento (`./components/ui/*`, `./components/reui/*`, …) y aliases `#components/*` para que el CLI de shadcn resuelva imports internos **dentro** del paquete.

Importar por el export del paquete, no por `@/` de web:

| Qué | Import |
|---|---|
| BoardUI Button / Chip | `@mtt/ui/components/base/buttons/button`, `…/base/badges/chip` |
| shadcn | `@mtt/ui/components/ui/<name>` |
| Frame ReUI | `@mtt/ui/reui/frame` (archivo: `components/reui/frame.tsx`) |
| Filtros / cascader / number-field | `@mtt/ui/components/reui/…` |
| Charts | `@mtt/ui/components/evilcharts/charts/…` |
| Data table | `@mtt/ui/components/data-table` |
| `cn` / `cx` | `@mtt/ui/utils` o `@mtt/ui/utils/cx` |
| Tema | `@mtt/ui/theme` |

Instalar (las primitivas **siempre** caen en `packages/ui`):

```bash
cd packages/ui && npx boardui@latest add <name>

# desde la raíz del monorepo (package.json → --cwd apps/web)
pnpm shadcn add button
pnpm shadcn add @reui/<nombre>
pnpm shadcn add @evilcharts/<nombre>
```

Hay **dos** `components.json`:

| Fichero | Rol |
|---|---|
| `apps/web/components.json` | El que usa `pnpm shadcn`. Alias `ui` → `@mtt/ui/components/ui` (y registries `@reui`, `@evilcharts`, `@mapcn`). |
| `packages/ui/components.json` | Aliases `#components`, `#lib`, `#hooks` para el código ya instalado en el paquete. CSS apunta a `apps/web/src/styles.css`. |

No lanzar shadcn “a pelo” contra `apps/web/src/components`. Si un add deja ficheros ahí, moverlos a `packages/ui` y cambiar imports a `@mtt/ui/…`.

- Apps importan `@mtt/ui/boardui.css`. `@source` del paquete UI en `apps/web/src/styles.css`.
- Tema: clase `.dark` + `boardui:theme`. Default light (cuerpo blanco OA).
- Look, tokens y reglas de UI: [DESIGN.md](../DESIGN.md).

## Features compartidas (`packages/features`)

`@mtt/features` guarda lo que usan dos apps o más. Una feature sube aquí cuando la usa una segunda app, no antes.

```
packages/features/src/
  locale/                  # locale.ts (idiomas, init script), use-locale.ts, ui/language-switcher.tsx
  brand/                   # ui/brand-mark.tsx
  <name>/                  # repository.ts, queries.ts, model.ts, ui/: la forma de apps/web/src/features/<name>
```

| Qué | Import |
|---|---|
| Idioma | `@mtt/features/locale/locale`, `@mtt/features/locale/use-locale` |
| Selector de idioma | `@mtt/features/locale/ui/language-switcher` |
| Logo | `@mtt/features/brand/ui/brand-mark` |

## Tests

| Dónde | Runner | Qué |
|---|---|---|
| `apps/web/test/*.test.ts` | vitest (`pnpm --filter web test`) | Router, format, models de presentación. **Prohibido** `*.test.ts` bajo `apps/web/src/`. Las reglas importadas de domain se prueban en domain. |
| `apps/web/test/*.test.tsx` | vitest + jsdom + Testing Library + MSW | Comportamiento de páginas: `renderApp(path)` monta la app entera; MSW (`test/server.ts`) responde como la API y falla ante cualquier ruta no declarada. Lo que se envía, lo que ve el usuario, adónde navega. El navegador (`pnpm dev:remote`) queda para lo visual. |
| `packages/domain/tests/<slice>/` | vitest | Validaciones y permisos de domain. |

No meter tests de UI/primitivas en `packages/ui` salvo que el propio paquete gane un runner.

## Web (fase 1)

### Portal público de documentación

La app de docs se sirve en el mismo origen que la web, bajo `/docs` (`/docs/overview`). Los headers públicos incluyen el enlace **Docs**, también en móvil.

El contenido vive en `apps/docs/content/docs/en` y `apps/docs/content/docs/es`. El mismo slug existe en los dos idiomas; el selector de idioma de la app elige el árbol (`hideLocale: always`, la URL no lleva prefijo). Para añadir una página, crear el `.mdx` en las dos carpetas con frontmatter `title` y apuntarlo en los dos `meta.json`. Un bloque ` ```mermaid ` se convierte en SVG al compilar (`apps/docs/src/lib/remark-diagrams.ts`, con `beautiful-mermaid`) y se pinta con `Diagram`; los colores son variables CSS (`.docs-diagram` en `apps/docs/src/docs.css`), así que el SVG sigue `boardui:theme` sin volver a dibujarse. El navegador no carga ninguna librería de diagramas. Las imágenes viven en `apps/docs/content/docs/assets/` y se enlazan con ruta relativa (`![texto alternativo](../assets/mesh-grid.svg)`): Vite las empaqueta con hash y ambos idiomas comparten el fichero. Una ruta absoluta (`/x.png`) apunta a `apps/docs/public/`.

`apps/docs` es una app TanStack Start. `fumadocsMdx()` compila la colección de `src/lib/source.ts`; el layout spacious vive en `src/routes/_docs.tsx`. La app se construye con base `/docs` (Vite `base` y Nitro `baseURL`) y sirve `/docs/*` y `/docs/api/search`. Caddy le pasa el `/docs` del sitio sin tocar la ruta; en desarrollo lo hace el proxy de Vite de `apps/web`. El portal usa el layout spacious de Fumadocs (`fumadocs-ui` apunta a `@fumadocs/base-ui`) con su propio header, separado del header público. Los colores reutilizan tokens OA mediante las variables `--color-fd-*`, definidas en la raíz solo mientras `.docs-portal` está montado (también llegan a los diálogos); fuera del portal quedan sin valor y las reglas globales de Fumadocs no afectan a la consola. Los textos de Fumadocs salen de los catálogos (`useDocsTranslations`); los controles de idioma y tema reutilizan los de la aplicación (`boardui:theme`). La búsqueda vive en `apps/docs/src/routes/api/search.ts` y responde en `/docs/api/search` con `createFromSource`.

Rutas: constantes en `apps/web/src/router/router.ts` (historias en [ui-stories.md](./ui-stories.md)). Landing pública en `/`. Login en `/login`. Inventario autenticado bajo `/console`. Fetch con `credentials: include`.

`VITE_API_URL` apunta a la API (compile-time; mismo ARG en `docker/Dockerfile`).

Imagen frontend: `docker build -f docker/Dockerfile .` — `vite build` con plugin `nitro()`, runtime `node .output/server/index.mjs` (puerto 80). Vite no es el proceso de producción. Nginx, si existe, solo como reverse proxy.

---

## Qué no hacer

- Editar ficheros generados en `packages/contracts`
- Duplicar tipos del OpenAPI en domain o en componentes
- Copiar en la web una regla que ya está en `packages/domain` (importarla)
- Importar en la web una entidad o un puerto de domain (solo funciones puras, constantes y tipos)
- Zod escrito a mano para bodies que el gen ya emite
- Meter reglas de “disallow antes de mover” en un `useEffect`
- Persistir API keys en el navegador (cuando llegue US-43)
- Meter primitivas shadcn/BoardUI/ReUI/EvilCharts en `apps/web/src` (van a `packages/ui`)
- Colocalizar `*.test.ts` dentro de `apps/web/src` (van a `apps/web/test/`)
- Exportar más de un componente desde el mismo `.tsx` (salvo `layout.tsx`: `Layout` + `Shell`)
- Crear `router.ts` y `router.tsx` juntos (usar `router/router.ts` + `router/app-router.tsx`)
- Que `layout.tsx` importe `router` desde `app-router` (ciclo). El instance entra por props desde `main.tsx`.
- Reintroducir `app.tsx`, `shell.tsx`, `chrome/`, `widgets.tsx`, `form-fields.tsx`
- Meter rutas o la landing dentro de `features/` (van a `src/pages/`; features son entidades)

---

## Orden de montaje

Hecho: workspace, `packages/ui`, `packages/contracts` (Hey API + Zod), `packages/domain`, web Query contra `GET /meshes`.

Pantallas US-11–31 siguen abiertas.

```bash
pnpm dev
```

Arranca Vite (`5173`) contra el backend local que lee `apps/web/.env` (`VITE_API_URL`, por defecto `http://localhost`). Contra la API desplegada: `pnpm dev:remote`. El frontend se ejecuta y valida siempre con `pnpm dev:remote`; el comportamiento lo cubren los tests vitest y el navegador solo sirve para revisión visual. Sincronizar el contrato: `pnpm openapi:sync`.

`GET /meshes` sigue el schema OpenAPI `Mesh` (incluye `psk_b64`). La UI no lo pinta; `Mesh.toListItem()` es la forma de dominio sin PSK.

Historias: [ui-stories.md](./ui-stories.md). API: [meshtastic-things-frontend-briefing.md](./meshtastic-things-frontend-briefing.md). Look: [DESIGN.md](../DESIGN.md).
