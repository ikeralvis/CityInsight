# CityInsight

Plataforma para que un ayuntamiento detecte problemas recurrentes a partir de
avisos ciudadanos y datos abiertos, y priorice soluciones.

> **Proyecto de demostración.** No es un servicio del Ayuntamiento de Bilbao.
> Los avisos de la demo son simulados y así se marcan.

| Demo | Dirección |
|---|---|
| Portal ciudadano | https://cityinsight-public.onrender.com |
| Panel municipal | https://cityinsight-backoffice.onrender.com (requiere cuenta) |

El plan gratuito duerme los servicios: la primera visita puede tardar.

## Qué hace

**Ciudadanía (portal público)**
- Envía un aviso con categoría, ubicación, foto y, si quiere, su correo.
- Consulta sus avisos entrando con un enlace de un solo uso, sin contraseña.
- Ve las actuaciones que el ayuntamiento ha decidido publicar.

**Personal municipal (panel)**
- Inicio con indicadores y alertas por categoría.
- Lista, ficha y gestión de estados de cada aviso, con historial.
- Prioridad calculada, que un gestor puede corregir.
- Mapa con avisos, cámaras, incidencias, ruido y tráfico.
- Analítica con evolución, tiempos, zonas y exportación a CSV.
- Aviso desde la calle para trabajadores, y alta y baja de cuentas.

## Arquitectura

```mermaid
flowchart LR
  C([Ciudadanía]) --> P[public<br/>Next.js :3000]
  S([Personal municipal]) --> B[backoffice<br/>Next.js :3002]
  P -->|solo /api/public| A[api<br/>NestJS :3001]
  B -->|/api| A
  A --> D[(PostgreSQL<br/>+ PostGIS)]
  A --> F[/fotos/]
  A -->|SMTP| M[Mailpit]
  A -->|descarga| O[Open Data<br/>Bilbao y Euskadi]
  B -.imágenes.-> CAM[Cámaras<br/>Diputación de Bizkaia]
  B -.teselas.-> OSM[OpenStreetMap]
  P -.teselas.-> OSM
```

- Cada navegador habla solo con **su web**, que reenvía las llamadas a la API.
  No hace falta CORS.
- El portal público reenvía únicamente `/api/public/*`: desde su dominio no se
  alcanzan las rutas internas. La API comprueba los permisos igualmente.
- Las webs no tienen lógica de negocio ni tocan la base de datos.

### Partes del repositorio

```
apps/
  api/          NestJS: lógica, datos, permisos, correo
  public/       Next.js: portal ciudadano
  backoffice/   Next.js: panel municipal
packages/
  shared/       tipos, reglas y validación (zod), comunes a las tres
  ui/           componentes y tema (Tailwind 4)
docs/           requisitos, historias, arquitectura, seguridad y decisiones
docker-compose.yml   entorno local completo
render.yaml          demo en la nube
```

```mermaid
flowchart TD
  public --> shared
  public --> ui
  backoffice --> shared
  backoffice --> ui
  api --> shared
```

### Módulos de la API

| Módulo | Responsabilidad |
|---|---|
| `auth` | Sesiones del personal, roles, bloqueo por intentos |
| `users` | Invitación y baja de cuentas |
| `citizens` | Acceso por enlace y "mis avisos" |
| `reports` | Avisos, fotos, estados y publicación |
| `priority` | Cálculo y corrección de la prioridad |
| `dashboard` | Indicadores y alertas |
| `analytics` | Evolución, tiempos, zonas y CSV |
| `datasets` | Descarga y copia de los datos abiertos |
| `mail` | Plantillas y envío de correo |

## Cómo funciona

### De un aviso a su resolución

```mermaid
sequenceDiagram
  actor C as Ciudadano
  participant P as Portal
  participant A as API
  participant D as Base de datos
  actor G as Gestor
  C->>P: Formulario y foto
  P->>A: POST /api/public/reports
  A->>A: Valida y recodifica la foto
  A->>D: Guarda el aviso
  A-->>C: Correo de confirmación (si dejó email)
  G->>A: Revisa en el panel
  A->>D: Calcula la prioridad al consultar
  G->>A: Cambia el estado
  A->>D: Guarda quién y cuándo
  A-->>C: Correo del nuevo estado
```

### Estados de un aviso

```mermaid
stateDiagram-v2
  [*] --> Recibido
  Recibido --> EnRevision: revisar
  EnRevision --> Aceptado
  EnRevision --> Descartado
  Aceptado --> Resuelto
  Aceptado --> Descartado
  Resuelto --> [*]
  Descartado --> [*]
  EnRevision: En revisión
```

### Prioridad y alertas

- **Prioridad** = peso de la categoría × avisos parecidos. Son parecidos los de
  la misma categoría, a menos de 200 m, de los últimos 30 días y no
  descartados. Se calcula al consultar, con PostGIS.
- **Alerta:** una categoría con 3 o más avisos abiertos en 30 días. El personal
  la sigue hasta cerrarla.

### Acceso del personal

```mermaid
sequenceDiagram
  participant N as Navegador
  participant B as Panel
  participant A as API
  participant D as Base de datos
  N->>B: Email y contraseña
  B->>A: POST /api/auth/login
  A->>D: Comprueba el hash Argon2id y los intentos
  A->>D: Guarda el hash del token
  A-->>N: Cookie HttpOnly con un JWT de 8 h
  N->>B: Petición con la cookie
  B->>A: Reenvía
  A->>A: Verifica la firma
  A->>D: La sesión sigue viva y la cuenta activa
  A-->>N: Respuesta según el rol
```

| Rol | Puede |
|---|---|
| `worker` | Enviar avisos desde la calle |
| `manager` | Además: ver y gestionar avisos, mapa, analítica y alertas |
| `admin` | Además: gestionar cuentas |

### Modelo de datos

```mermaid
erDiagram
  APP_USER ||--o{ SESSION : abre
  APP_USER ||--o{ PASSWORD_TOKEN : recibe
  APP_USER |o--o{ REPORT : "envía (trabajador)"
  CATEGORY ||--o{ REPORT : clasifica
  REPORT ||--o{ STATUS_CHANGE : registra
  APP_USER |o--o{ STATUS_CHANGE : hace
  CATEGORY ||--o{ ALERT_CHANGE : sigue
  CITIZEN_LINK {
    text email
    text token_hash
  }
  CITIZEN_SESSION {
    text email
    text token_hash
  }
  DATASET {
    text key
    jsonb features
    timestamp fetched_at
  }
```

## Datos abiertos

| Capa | Fuente | Licencia | Se refresca cada |
|---|---|---|---|
| Ruido | Ayuntamiento de Bilbao | CC BY 3.0 ES | 30 min |
| Tráfico | Ayuntamiento de Bilbao | CC BY 3.0 ES | 5 min |
| Incidencias del día | Open Data Euskadi | CC BY 4.0 | 10 min |
| Cámaras | Open Data Euskadi (Diputación de Bizkaia) | CC BY 4.0 | 24 h |

Si una descarga falla, se sirve la última copia. `bilbao.eus` rechaza las
peticiones desde Render, así que la demo usa una copia fechada de ruido y
tráfico. Las imágenes de las cámaras no se copian ni se guardan.

## Arrancar en local

Hace falta Docker. Para compilar fuera de él, Node 24 y pnpm.

```bash
cp .env.example .env        # y poner una contraseña en POSTGRES_PASSWORD
docker compose up -d --build
docker compose exec api node dist/cli/create-user.js <email> admin
docker compose exec api node dist/cli/seed-demo.js   # avisos simulados
```

| Servicio | Dirección |
|---|---|
| Portal | http://localhost:3000 |
| Panel | http://localhost:3002 |
| Correos de prueba | http://localhost:8025 |

### Desarrollo y pruebas

```bash
pnpm install && pnpm build
pnpm typecheck
pnpm test                   # necesita la base de datos levantada
pnpm --filter @cityinsight/api db:generate   # nueva migración
```

## Despliegue

```mermaid
flowchart LR
  G[GitHub<br/>rama feat/render] -->|auto deploy| R
  subgraph R[Render · Fráncfort · plan gratuito]
    P[cityinsight-public] --> A[cityinsight-api]
    B[cityinsight-backoffice] --> A
    A --> D[(cityinsight-db)]
  end
```

Limitaciones de la demo (ADR 0014): no sale correo (ni "Mis avisos" ni
invitaciones), las fotos se pierden al redesplegar y la base de datos gratuita
caduca el 2027-01-23.

## Seguridad

Acceso denegado por defecto, contraseñas con Argon2id, tokens guardados como
hash, validación de toda entrada, consultas parametrizadas, fotos recodificadas
sin metadatos y cabeceras CSP y HSTS. **No está certificado** y no se ha hecho
un test de intrusión. Lo hecho y lo pendiente: [docs/seguridad.md](docs/seguridad.md).

## Estado

Hechas las fases 1 a 5; la 6 (análisis) en curso. Faltan el detalle por barrios
(HU-07), los informes públicos y la fase de publicación (proxy, CI, pruebas de
extremo a extremo y plazos de conservación). Ver [docs/plan.md](docs/plan.md).

## Documentación

- [Requisitos](docs/requisitos.md) e [historias de usuario](docs/historias.md)
- [Arquitectura](docs/arquitectura.md)
- [Decisiones (ADR)](docs/decisiones/)
- [Seguridad](docs/seguridad.md)

## Licencia

Todos los derechos reservados; el repositorio se publica como portfolio. Ver
[LICENSE](LICENSE).
