# Arquitectura

Estado: **aprobado** (2026-12-24). Cubre el MVP.

## Vista general
```mermaid
flowchart LR
  C[Ciudadano] --> P[public: Next.js]
  S[Personal municipal] --> B[backoffice: Next.js]
  P -->|/api/public| A[api: NestJS]
  B -->|/api| A
  A --> D[(db: PostgreSQL + PostGIS)]
  A --> F[volumen de fotos]
  A --> M[mail: Mailpit]
  A -->|importación| O[Datos abiertos]
```

Cinco contenedores en Docker Compose: `public`, `backoffice`, `api`, `db` y
`mail`.

Cada navegador habla solo con su web, que reenvía las llamadas a la API. No
hace falta CORS y la API no se publica fuera.

| Web | Para quién | Exposición |
|---|---|---|
| `public` | Ciudadano, sin cuenta | Internet |
| `backoffice` | Trabajadores, gestores y administrador | Restringible a red interna o VPN |

`public` solo reenvía `/api/public/*`, así que las rutas internas no se pueden
alcanzar desde el dominio público. La API comprueba los permisos igualmente.

El formulario del trabajador (HU-04) va en `backoffice` y debe funcionar en
móvil. Si el backoffice queda tras una VPN, el trabajador la necesitará.

El análisis y el procesado viven en la API, no en las webs. Cuando las tareas
sean pesadas (IA), se añadirá un contenedor `worker` con el mismo código.

## Estructura del repositorio
```
apps/public       Next.js, portal ciudadano
apps/backoffice   Next.js, personal municipal
apps/api          NestJS
packages/shared   tipos y esquemas de validación comunes
packages/ui       componentes comunes
docker-compose.yml
```
Monorepo con pnpm workspaces.

## Módulos de la API
| Módulo | Responsabilidad | Historias |
|---|---|---|
| auth | Sesiones, roles, bloqueo por intentos | HU-06 |
| users | Alta y baja de cuentas | HU-05 |
| reports | Avisos, fotos, estados | HU-01, 02, 04, 07, 08, 11 |
| priority | Cálculo y corrección | HU-09, 10 |
| notifications | Correos | HU-03 |
| datasets | Importación y capas | HU-12, 14 |
| dashboard | Indicadores y alertas | HU-13, 14, 17, 18 |
| citizens | Acceso por enlace y mis avisos | HU-15 |

Regla: un módulo usa otro solo por su servicio público, nunca consultando sus
tablas. La excepción es `priority`, que lee avisos para contar parecidos.

El chatbot y la IA serán módulos nuevos que usen el servicio de `reports`.

## Modelo de datos
```mermaid
erDiagram
  USER ||--o{ SESSION : tiene
  USER |o--o{ REPORT : "envía (trabajador)"
  CATEGORY ||--o{ REPORT : clasifica
  REPORT ||--o{ STATUS_CHANGE : registra
  USER ||--o{ STATUS_CHANGE : hace
  DATASET ||--o{ FEATURE : contiene
```

| Tabla | Campos principales |
|---|---|
| user | email, password_hash, role (worker, manager, admin), active, failed_attempts, locked_until |
| session | token_hash, user_id, expires_at |
| category | name, weight |
| report | category_id, description, location (punto), photo_key, email, status, manual_priority, author_id, observed_urgency, action_taken, is_simulated, created_at |
| status_change | report_id, from_status, to_status, user_id, created_at |
| dataset | name, source_url, license, imported_at |
| feature | dataset_id, external_id, geometry, properties (JSON) |
| alert_change | category_id, status, user_id, created_at |
| citizen_link, citizen_session | email, token_hash, expires_at |

Lo construido difiere en dos puntos: cada capa de datos abiertos es una sola
fila de `dataset` con su GeoJSON (no hay tabla `feature`), y `manual_priority`
aún no existe.

`author_id` vacío significa aviso ciudadano.

## Prioridad
Se calcula al consultar, no se guarda: una consulta con `ST_DWithin` (200 m) y
filtro por categoría y últimos 30 días, sobre un índice espacial. Si hay
`manual_priority`, sustituye al valor calculado. Con pocos miles de avisos
basta; si la lista se vuelve lenta, se guardará el valor calculado.

## Seguridad
- Contraseñas con Argon2id. Sesiones en base de datos, con cookie `HttpOnly`,
  `SameSite=Lax` y `Secure` fuera de local.
- Permisos por rol comprobados en la API, denegando por defecto.
- Validación de toda entrada en la API.
- Límite de frecuencia en envío anónimo e inicio de sesión. Hay que comprobar
  que la API recibe la IP real a través de la web.
- Fotos: se recodifican para quitar metadatos, con nombre generado, y solo se
  sirven a usuarios autorizados.
- Secretos en variables de entorno; `.env.example` sin valores reales.

## Correo
La API envía por SMTP. En local, a Mailpit. Si el envío falla, el aviso se
guarda igualmente y se registra el error; en el MVP no se reintenta.

## Datos abiertos
La API descarga cada fuente cuando se pide y la copia guardada ha caducado
(tráfico 5 minutos, ruido 30). Si falla, sirve la copia anterior.

| Fuente | Estado |
|---|---|
| Sonómetros de Bilbao: ubicación (GeoJSON) | Visto en el catálogo, sin descargar |
| Sonómetros: mediciones en dB cada 15 min, últimos 30 días (JSON, CSV) | Visto en el catálogo, sin descargar |
| Obras con afección al tráfico (GeoJSON) | Visto en el catálogo, sin descargar |
| Habitantes por barrio (CSV, 2016-2023) | Visto en el catálogo, sin descargar |
| Estado del tráfico de Bilbao (GeoJSON, CC BY 3.0 ES) | Visto en el catálogo, sin descargar |
| Barrios de Bilbao | El CSV oficial trae solo código y nombre, **sin polígonos** |
| INE, geoBilbao | Sin explorar |

Primera capa propuesta: sonómetros, con su última medición.

**Riesgo:** RF-07 pide ver los barrios en el mapa y aún no hay polígonos.
Antes de la entrega 2: buscar en geoBilbao y geoEuskadi; si no hay, usar
OpenStreetMap (licencia ODbL).

## Mapa
Leaflet con teselas de OpenStreetMap, citando la fuente. Necesita internet y
sirve para desarrollo; un uso real requeriría revisar su política de teselas.

## Pruebas
- Unitarias: reglas de prioridad y de estados.
- Integración: API contra un PostgreSQL real en contenedor.
- Extremo a extremo: Playwright, del aviso al gestor.
- Los criterios de aceptación de cada historia son la lista de pruebas.

## Despliegue
En local, `docker compose up`. El alojamiento público se decidirá después. Para
Cloud Run habría que llevar las fotos a almacenamiento de objetos, por eso el
acceso a ellas va detrás de una interfaz.

## Preguntas abiertas
1. ¿Los avisos descartados cuentan para la prioridad? Propuesta: no.
2. Límites: propuesta de 5 MB por foto, 5 avisos por hora e IP y 5 intentos de
   acceso antes de bloquear 15 minutos.
3. Textos traducibles: ¿next-intl o i18next? Propuesta: next-intl.
4. ¿Cuánto tiempo se conservan los avisos y los emails?
