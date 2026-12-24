# 0002 — Web propia en contenedor, integrable

- Estado: aceptada
- Fecha: 2026-12-24

## Contexto
El producto se quiere vender a ayuntamientos, que pueden usar portales
distintos (por ejemplo, Liferay).

## Opciones
- Desarrollar dentro de Liferay: integración directa, pero ata el producto a
  Java y a las versiones de Liferay.
- Web propia en contenedor (Docker): independiente del portal del cliente.

## Decisión
Web propia en contenedor, preparada para integrarse.

## Consecuencias
La integración con Liferay (iframe o client extension, e inicio de sesión
único) es un trabajo aparte, a valorar cuando un cliente lo pida.
