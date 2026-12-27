# Instrucciones para agentes

Bun + Turborepo: los scripts van con `bun run`, porque `bun test` y `bun build` son órdenes propias de Bun. Las convenciones las hacen cumplir lint y tests: si fallan, el mensaje dice la regla.

Hecho = verde: `bun run lint && bun run typecheck && bun run test && bun run --filter web check-messages`.

`bun run dev:remote` usa la API de staging: no crees, cambies ni borres datos sin aprobación.

Una rama nueva por pull request, creada desde `develop` y abierta contra `develop` (`git switch -c <rama> origin/develop`); nunca un worktree. `main` solo recibe la pull request de release desde `develop`.

Badges (2026-12-25): una insignia (`StateLabel`) es el estado de un registro, el rol de un dispositivo, su acceso o una marca (Bloqueado, Calculado). Lo que sigue en marcha (en vivo, conectado, enviando, ejecutándose) lleva punto (`StatusBadge`, sobre Status de Dice UI), que late mientras funciona. Verde: funciona. Naranja o coral (el de la marca, `status-rose`; no hay otro rojo): alguien tiene que mirarlo. Cian: gateway, como en los mapas. Público en azul y Privado en naranja (`AccessLabel`). Gris: lo demás (nodo, en cola, terminado, desconocido, marcas). En las tablas de alarmas también lo son el canal (gris, con su icono) y el detector: gris si solo está configurado; en el historial, naranja si faltan lecturas y coral si llegan mal. En una tabla cada dato va en su columna: ni insignias junto al nombre ni dos datos en una celda. Firmware, propietario y tiempos van en texto.

Líneas de alineación (2026-12-24): el texto de un `Frame` o un KPI de página (`kpiPlateClass`) empieza a 20 px del borde; el icono de un aviso (`Alert`), a 12; en el menú lateral, iconos centrados a 28 px, etiquetas a 44 y títulos a 22. Los controles sobre un mapa van a 16 px. El título de página y sus acciones comparten centro (`pageActionClass`). En una columna numérica la cabecera termina donde sus cifras. En móvil las filas de una tabla son registros separados por una línea, con el texto en la línea del `Frame`; una lista seleccionable sangra hacia fuera y su texto no se mueve.
