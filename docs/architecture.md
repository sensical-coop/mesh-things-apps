# Arquitectura — decisiones que el código no cuenta

Los límites entre paquetes y carpetas los hacen cumplir `pnpm lint` (`eslint.config.mjs`) y `pnpm test:repo` (`tests/`). Aquí queda el porqué y lo que un check no ve.

## Paquetes

```
docs/openapi.json --> packages/contracts (Orval: cliente, tipos, Zod)
apps/web, apps/docs --> packages/features --> packages/ui + packages/contracts + packages/domain
```

- **contracts**: solo el borde HTTP. Zod no se escribe a mano para shapes del OpenAPI: una constraint nueva va a la API y se regenera; nunca `.refine()` encima del gen ni tipos reexportados "porque el gen es feo". Los forms validan con `safeParse` del `*Request` generado y leen `result.error` en el mismo tick (el error map es lazy). Nada de `z.compile()` ni `z.fromJSONSchema()` hasta que un profiler lo pida.
- **domain**: reglas puras sobre formas planas. El reloj entra como `now`; status y motivos son objetos `const` en `status.ts` (`ExportStatus.Ready`) y el literal solo aparece en la definición. Una invariante de negocio (PSK, disallow antes de mover) va aquí, no a Zod ni a un `useEffect`. Antes de escribir una regla en la web, busca en `packages/domain/src/<slice>/`: una regla vive una vez.
- **features** (`packages/features`): una feature sube aquí cuando la usa una segunda app, no antes.
- **ui**: no sabe nada de la app; los textos le llegan por props.

## Web

- **Adaptar una vez.** El DTO generado se convierte a la forma plana de domain en la feature (`model.ts` o un helper suyo: `principalOf(me)`, `canEditBlueprint(me, row)`). La página llama al adaptador.
- **Feature `ui/` solo si se reutiliza** en varias rutas. Una pieza de una sola página, o que compone varias features, va junto a su `page.tsx`: una feature no importa la `ui/` de otra que la importe a ella.
- **Cache.** Toda mutación que acaba bien invalida la cache entera (`lib/query-client.ts`, `MutationCache.onSettled`): un diálogo no invalida claves a mano. Login y alta esperan `useRefreshMe` antes de navegar.
- **Carga.** Cada `route.ts` carga su `page.tsx` con `lazyRouteComponent`; el `Shell` y `guardedPage` también son lazy para que la entrada en frío no traiga el cliente ni Zod. Lo que solo vive en un popover va con `React.lazy`. `check-bundle` falla si una ruta pasa su presupuesto.
- **Router.** `layout.tsx` no importa el instance de `app-router.tsx` (ciclo): entra por props desde `main.tsx`. `router.ts` y `router.tsx` no pueden convivir en Darwin; por eso `app-router.tsx`.
- **Roles.** La web decide con `@mtt/domain/authz/authz.ts`; la API decide de verdad. Una API key nunca se guarda en el navegador.
- **Tests.** El comportamiento de una página se prueba con `renderApp(path)` (`apps/web/test/render.tsx`) contra MSW (`test/server.ts`, falla ante rutas no declaradas): lo que se envía, lo que se ve, adónde navega. Las reglas de domain se prueban en `packages/domain/tests/<slice>/`. El navegador queda para lo visual.

## Docs (`apps/docs`)

TanStack Start + Fumadocs, servido bajo `/docs` del mismo origen (Caddy en producción, proxy de Vite de `apps/web` en desarrollo). Una página nueva lleva su `.mdx` con frontmatter `title` en `content/docs/en` y `content/docs/es`, y su slug en los dos `meta.json` (lo comprueba `test:repo`). Un bloque ` ```mermaid ` se compila a SVG (`src/lib/remark-diagrams.ts`) y sigue el tema por variables CSS. Las imágenes viven en `content/docs/assets/` con ruta relativa. Los colores de Fumadocs (`--color-fd-*`) solo existen mientras `.docs-portal` está montado.

## Entorno

`VITE_API_URL` es compile-time (mismo ARG en `docker/Dockerfile`). La imagen corre `node .output/server/index.mjs`; Vite no es el proceso de producción.
