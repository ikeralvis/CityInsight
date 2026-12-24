# 0016 — Cámaras e incidencias, y caché del panel

Estado: aceptada (2026-12-24)

## Fuentes
Cámaras e incidencias salen de la API de tráfico de Open Data Euskadi
(`api.euskadi.eus/traffic`, CC BY 4.0). Las imágenes no se copian ni se guardan:
el navegador las pide a su dueño.

Solo se usan las cámaras de la Diputación de Bizkaia: el 2026-12-24 los enlaces
de imagen de Bilbao (166) y del Gobierno Vasco daban error 404.

Pendiente: GeoBilbao (no hemos localizado sus servicios de capas) y calidad del
aire (`api.euskadi.eus/air-quality`, responde; falta decidir para qué).

## Caché
Lo ya cargado se guarda en memoria, se pinta al volver y se refresca por detrás.
Se pierde al recargar y se borra al salir.

- Alternativas: SWR o TanStack Query (más completos; no hacen falta para esto);
  `localStorage` (dejaría datos en el equipo después de salir).
- Coste: durante un instante puede verse el dato anterior.
