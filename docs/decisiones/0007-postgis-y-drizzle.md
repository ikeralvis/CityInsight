# 0007 — PostGIS y Drizzle

- Estado: aceptada
- Fecha: 2026-12-24

## Contexto
Hay que contar avisos a menos de 200 m y guardar capas geográficas.

## Opciones
- Calcular distancias en el código: sencillo al principio, no escala y no sirve
  para polígonos.
- PostGIS: índices y consultas espaciales en la base de datos.
- Acceso a datos con Prisma: muy cómodo, con poco soporte espacial.
- Acceso a datos con Drizzle: cercano a SQL, permite consultas espaciales.

## Decisión
PostGIS con Drizzle y migraciones versionadas.

## Consecuencias
Se aprende SQL de verdad. Algunas consultas espaciales se escribirán a mano.
