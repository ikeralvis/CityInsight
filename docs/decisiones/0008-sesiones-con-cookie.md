# 0008 — Sesiones en base de datos con cookie

- Estado: aceptada
- Fecha: 2026-12-24

## Contexto
Una cuenta dada de baja debe perder el acceso al momento (HU-05).

## Opciones
- JWT sin estado: no consulta la base de datos, pero es difícil de revocar.
- Sesiones en base de datos: una consulta por petición, revocación inmediata.
- Servicio externo de identidad: potente, con otra pieza que operar.

## Decisión
Sesiones en base de datos y cookie `HttpOnly`.

## Consecuencias
El inicio de sesión institucional (SSO) se añadiría más adelante sobre las
mismas sesiones.
