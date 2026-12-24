# 0009 — Web pública y backoffice separados

- Estado: aceptada
- Fecha: 2026-12-24

## Contexto
El portal ciudadano está expuesto a internet y el panel municipal maneja avisos
privados. Concreta el frontend de la decisión 0003.

## Opciones
- Una sola web con zona privada: menos piezas; todo se publica junto.
- Dos webs: se despliegan y protegen por separado, con algo de duplicación.

## Decisión
Dos aplicaciones Next.js, `public` y `backoffice`, sobre una misma API, con
componentes y tipos compartidos.

## Consecuencias
El backoffice puede quedar en una red interna. Hay un contenedor más que
construir y mantener.
