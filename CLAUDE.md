# CityInsight

## Contexto
Plataforma para que un ayuntamiento detecte problemas recurrentes a partir de
avisos ciudadanos y datos abiertos, y priorice soluciones.
Equipo: Iker y Claude, unas 6 h/semana. El objetivo incluye aprender.

## Fase actual
Arquitectura (requisitos e historias aprobados). No se escribe código de la aplicación hasta aprobar requisitos,
historias y arquitectura.

## Stack
Frontend Next.js y backend Node/TypeScript separados, PostgreSQL y Docker
Compose (ADR 0003). Framework del backend sin decidir.

## Comandos
Aún no hay. Se añaden cuando exista el proyecto.

## Convenciones
- Documentación en español; código e identificadores en inglés.
- Commits con Conventional Commits; una rama por cambio.
- IDs trazables: requisitos RF-01 / RNF-01, historias HU-01.
- Cada decisión relevante, un ADR en `docs/decisiones/`.

## Reglas de trabajo
- Explicar las decisiones y sus alternativas.
- No avanzar de fase sin aprobación.
- No suponer: lo que no se sabe va a "preguntas abiertas".
- Ningún secreto ni dato personal real en el repo.
- No presentar datos simulados como reales.

## Documentos
- `docs/requisitos.md`, `docs/historias.md`, `docs/arquitectura.md`
- `docs/decisiones/`

## Referencia
El prototipo anterior está en la etiqueta git `prototipo-v0`.
