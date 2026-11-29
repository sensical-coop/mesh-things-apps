# Roles y permisos

Fuente de verdad en código: `packages/domain/src/authz/authz.ts`. La web llama a esas funciones y no duplica la matriz; la API decide en el servidor. Los flags OpenAPI `is_superuser`, `is_staff` y `role` se derivan del rol, no al revés.

Cuatro roles. Un actor inactivo (`isActive: false`) no pasa ninguna comprobación.

## Roles

| Rol | Flags OpenAPI | Quién es |
|---|---|---|
| `owner` | `is_superuser: false`, `is_staff: false` | Dueño de mallas. Edita solo lo suyo; además lee mallas públicas. |
| `operator` | `is_superuser: false`, `is_staff: false`, `role: operator` | Owner que además da de alta **fuentes** (brokers MQTT remotos). Solo ve y usa las suyas. |
| `staff` | `is_superuser: false`, `is_staff: true` | Operación interna. Lee el catálogo entero. No ve PSK. No escribe. |
| `superuser` | `is_superuser: true`, `is_staff: true` | Admin. Lee y escribe todo, incluido el PSK y el email de cada owner. |

`superuser` implica staff en el flag HTTP (Django-shaped). El rol de dominio sigue siendo `superuser`. El campo HTTP `role` solo vale `member` u `operator` (`roleFlag`); todo lo que no es `operator` sale como `member`.

## Recursos

La unidad de pertenencia es `owner_id` en malla y blueprint. Un device hereda el owner de su malla.

Un `operator` es un `owner` a todos los efectos de mallas, devices y blueprints; la tabla solo lo separa donde difiere.

| Capacidad | Función | owner | operator | staff | superuser |
|---|---|---|---|---|---|
| Listar / leer mallas y devices | `canReadMesh` | las suyas y las públicas (`is_public`) | igual que owner | todas | todas |
| Ver `psk_b64` | `canSeePsk` | la suya | la suya | no | sí |
| Crear / editar malla o device | `canWriteMesh` | las suyas | las suyas | no | sí |
| Crear blueprint | `canWriteCatalog` | sí (queda a su nombre) | sí | no | sí |
| Gestionar fuentes (`/sources`) | `canManageSources` / `visibleSources` | no (403) | solo las suyas; ajenas 404 | no (403) | todas |
| Gestionar destinos (`/sinks`) | `canManageSinks` / `visibleSinks` | no (403) | solo los suyos; ajenos 404 | no (403) | todos |
| Asociar una malla o device a un destino | `canWriteMesh` + `archivesFor` (dueño de la malla) | — | en sus mallas | no | en mallas de un operator |
| Ver `source_id` de una malla | `canSeeMeshSource` | solo en las suyas | solo en las suyas | no | todas (solo lectura en ajenas) |
| Cambiar `source_id` de una malla | — | — | en las suyas, solo a una fuente propia | no | en las suyas |
| Ver el ajuste de archivo de un device | `canSeeArchiveSetting` | en sus mallas | en sus mallas | no | todos |
| Activar el archivo de un device | `archivesFor` (dueño de la malla) | no (400) | en sus mallas | no | en mallas de un operator |
| Leer el archivo de una malla | `canReadArchive` | no (404) | las suyas | no (404) | todas |
| Pedir el rol operator | `canRequestOperator` | sí (una pendiente a la vez) | no (ya lo es) | no | no |
| Aprobar / rechazar peticiones | `canDecideOperatorRequests` | no | no | no | sí |
| Ver email y flags de un owner | `canReadOwnerEmail` | solo el propio | solo el propio | no (directorio público) | sí |
| `GET /owners` | — | `OwnerPublic` | `OwnerPublic` | `OwnerPublic` | `OwnerRead` completo |

`visibleMeshes` recorta la lista de mallas con `canReadMesh`. `visibleBlueprints` enseña las plantillas propias y las públicas (staff y superuser, todas); editar exige `canWriteBlueprint` (dueño, o superuser si el dueño borró su cuenta) y vincular a un device, `canAttachBlueprint` (públicas o del dueño de la malla).

Leer no es editar: en una malla pública ajena el lector no ve PSK ni devices rechazados (`is_allowed: false`), y recibe 403 en cualquier write. En web, `canEditMesh` (`features/mesh/model.ts`) oculta toda acción de escritura (editar, borrar, registrar, ajustes de device, alarmas) cuando la malla no es suya.

`source_id` se devuelve al dueño de la malla y a los superusers (solo lectura en ajenas); `psk_b64` sigue siendo solo del dueño. Asociar una fuente que el actor no ve responde 400 en `source_id`, igual que un id inexistente; reenviar la fuente actual siempre se acepta. En web, `canManageSources` (`features/source/model.ts`) decide la pestaña Sources y el selector de fuente en *Edit mesh*.

404 vs 403: si el actor no puede **leer** el recurso, la API responde 404 (no revela que existe). Si puede leer pero no escribir, 403.
