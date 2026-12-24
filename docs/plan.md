# Plan por fases y avance

Actualizado: 2026-12-24. Se actualiza al cerrar cada tanda.

## Las tres partes
| Parte | Código | Para quién | Contenido |
|---|---|---|---|
| Pública | `apps/public` | Ciudadano | Inicio y bienvenida, formulario, acceso, mis avisos, informes |
| Privada | `apps/backoffice` | Personal municipal | Inicio con indicadores, tablas, mapa, gestión, cuentas |
| API | `apps/api` | Las dos webs | Toda la lógica, los datos, los permisos y el correo |

Las webs no tienen lógica propia ni tocan la base de datos (ADR 0003 y 0009).
Lo común vive en `packages/shared` (reglas y tipos) y `packages/ui` (diseño).

## Fases
| Fase | Pública | Privada | API | Estado |
|---|---|---|---|---|
| 0. Especificación | | | | Hecha |
| 1. Del aviso al gestor | Formulario | Acceso y lista | Avisos y sesiones (HU-01, 06, 08) | Hecha |
| 2. Completar el aviso | Foto y correo | Trabajador y cuentas | HU-02 a 05 | Hecha |
| 3. Vigilar y gestionar | Portal accesible | Design system, inicio, alertas, mapa, estados | HU-11, 13, 14, 17, 18 | Hecha |
| 4. Portal completo | Inicio y bienvenida, actuaciones en marcha | Publicar cada actuación | HU-16 | Hecha |
| 5. Cuentas de ciudadano | Acceso y mis avisos | | HU-15 | Hecha |
| 6. Analizar | Informes públicos | Analítica, prioridad, barrios | HU-07, 09, 10, 12, 19 a 23 | En curso: faltan HU-07 y los informes públicos |
| 7. Publicar | | | Proxy, HTTPS, CI, pruebas de extremo a extremo, plazos de conservación | Pendiente |
| MVP 2 | Chatbot | Propuestas de mejora | IA (ADR 0005) | Aplazado |

## Antes de cada fase
- **Fase 6:** conseguir los polígonos de los barrios (el CSV oficial no los
  trae).

## Seguridad y normas
Ver `docs/seguridad.md` (no hay certificación).

## Demo en la nube
Render, plan gratuito (ADR 0014). Se despliega al subir la rama `feat/render`.
- Portal: https://cityinsight-public.onrender.com
- Panel: https://cityinsight-backoffice.onrender.com (usuario
  `admin@example.test`; la contraseña está en el panel de Render, variable
  `BOOTSTRAP_ADMIN_PASSWORD` del servicio `cityinsight-api`).
- La base de datos gratuita caduca el 2027-01-23.

## Pendiente conocido
- Correo: cada dirección recibe como máximo 5 correos por hora desde el
  formulario público. Antes de publicar hacen falta además el proxy y un
  CAPTCHA.
- Los informes públicos no tienen historia: falta decidir qué cifras se publican.
- La analítica de un año compara con un periodo casi sin datos simulados.
- El ciudadano no puede borrar sus datos y no hay plazo de conservación del
  correo (fase 7).
- El límite de envíos y de intentos se salta falseando `X-Forwarded-For`. Hay
  que poner un proxy antes de publicar (fase 7).
- HU-07: el mapa muestra los avisos, pero no por barrios ni con detalle
  completo desde el punto.
- Sin CI. La auditoría de accesibilidad se pasa a mano (axe); falta probar con
  teclado y lector de pantalla.
- Los umbrales de los indicadores son una propuesta sin validar.
- Las alertas cuentan toda la ciudad, no por zona.

## Ideas reutilizables del prototipo (`prototipo-v0`)
Análisis por barrios con pestañas, propuestas ciudadanas con apoyos y modo
oscuro. Se reaprovechan como ideas, no como código.
