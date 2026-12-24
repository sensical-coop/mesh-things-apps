# Instrucciones para agentes

pnpm + Turborepo. Las convenciones las hacen cumplir lint y tests: si fallan, el mensaje dice la regla.

Hecho = verde: `pnpm lint && pnpm typecheck && pnpm test && pnpm test:repo && pnpm --filter web check-messages`.

`pnpm dev:remote` usa la API de staging: no crees, cambies ni borres datos sin aprobación.

Una rama nueva por pull request, creada desde `develop` y abierta contra `develop` (`git switch -c <rama> origin/develop`); nunca un worktree. `main` solo recibe la pull request de release desde `develop`.

Chips: el `Chip` con relleno es solo para un aviso puntual en la cabecera de una página, nunca en filas de tabla ni tarjetas repetidas. Categorías y estados normales van en texto; un estado que pide atención usa `StateLabel` con `tone` (punto + texto; en una celda el punto cuelga del relleno y el texto sigue la línea de la cabecera).

Líneas de alineación (2026-12-24): el texto de un `Frame`, un aviso (`px-5`) o un KPI de página (`kpiPlateClass`) empieza a 20 px del borde; en el menú lateral, iconos centrados a 28 px, etiquetas a 44 y títulos a 22. Los controles sobre un mapa van a 16 px. El título de página y sus acciones comparten centro (`pageActionClass`). En una columna numérica la cabecera termina donde sus cifras. En móvil las filas de una tabla son registros separados por una línea, con el texto en la línea del `Frame`; una lista seleccionable sangra hacia fuera y su texto no se mueve.
