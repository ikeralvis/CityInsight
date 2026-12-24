# CityInsight

## Contexto
Plataforma para que un ayuntamiento detecte problemas recurrentes a partir de
avisos ciudadanos y datos abiertos, y priorice soluciones.
Equipo: Iker y Claude, unas 6 h/semana. El objetivo incluye aprender.

## Fase actual
Implementación. Fases 1 a 5 hechas; la siguiente es la 6. Ver `docs/plan.md`.

## Stack
Dos webs Next.js (`public`, `backoffice`), API NestJS, PostgreSQL + PostGIS con
Drizzle y Docker Compose. Ver `docs/arquitectura.md`.
Estilos: Tailwind y componentes de `packages/ui` (guía en `/styleguide`).

## Comandos
- `docker compose up -d --build`: levanta todo; portal en http://localhost:3000 y
  backoffice en http://localhost:3002. Correos de prueba: http://localhost:8025.
- `docker compose exec api node dist/cli/create-user.js <email> admin`: crea una
  cuenta (o cambia su contraseña) y la muestra una vez.
- `docker compose exec api node dist/cli/seed-demo.js`: avisos simulados.
- `pnpm install && pnpm build`: instala y compila en local.
- `pnpm typecheck` y `pnpm test` (necesita `db` levantada y compilar `shared`).
- `pnpm --filter @cityinsight/api db:generate`: nueva migración.

Antes de la primera vez, copiar `.env.example` a `.env`.

## Convenciones
- Documentación en español; código e identificadores en inglés.
- Commits con Conventional Commits, sin líneas de coautoría; una rama por cambio.
- IDs trazables: requisitos RF-01 / RNF-01, historias HU-01.
- Cada decisión relevante, un ADR en `docs/decisiones/`.

## Reglas de trabajo
- Explicar las decisiones y sus alternativas.
- No avanzar de fase sin aprobación.
- No suponer: lo que no se sabe va a "preguntas abiertas".
- Ningún secreto ni dato personal real en el repo.
- No presentar datos simulados como reales.

## Documentos
- `docs/plan.md`: fases y avance.
- `docs/requisitos.md`, `docs/historias.md`, `docs/arquitectura.md`
- `docs/decisiones/`

## Referencia
El prototipo anterior está en la etiqueta git `prototipo-v0`.
