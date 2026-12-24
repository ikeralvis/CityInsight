# 0003 — Frontend y backend separados, en contenedores

- Estado: aceptada
- Fecha: 2026-12-24

## Contexto
El proyecto debe poder montarse fácilmente, en un VPS o en la nube.

## Opciones
- Una sola aplicación Next.js: menos piezas, API acoplada a la web.
- Frontend y backend separados: contrato explícito, dos despliegues.
- Microservicios: demasiado coste de operación para este equipo.

## Decisión
Frontend (Next.js) y backend (Node y TypeScript, monolito modular) separados,
cada uno en su contenedor, con PostgreSQL y Docker Compose.

## Consecuencias
En un VPS se despliega con Compose. En Cloud Run se usarían las mismas
imágenes, con la base de datos aparte. El alojamiento y el framework del
backend (NestJS o Hono) siguen sin decidir.
