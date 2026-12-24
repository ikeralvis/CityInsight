# Requisitos

Estado: **aprobado** (2026-12-24). Origen: `entrevista.md`.

## Problema
Un ayuntamiento recibe quejas e incidencias por vías dispersas (oficina,
limpieza, otros servicios) y le cuesta ver qué se repite y qué atender antes.
Es una hipótesis: no se ha validado con ningún ayuntamiento.

## Objetivo del proyecto
Aprender (desarrollo guiado por especificaciones, infraestructura) y servir de
portfolio. Se simula la venta a Bilbao como cliente ficticio, sin relación ni
respaldo del Ayuntamiento, y sin usar su logotipo. Cada ayuntamiento instalaría
su propia copia.

## Usuarios
| Rol | Qué hace |
|---|---|
| Ciudadano | Envía avisos sin registrarse, sobre todo desde el móvil |
| Trabajador municipal | Con su cuenta, envía avisos con más datos (p. ej. limpieza) |
| Gestor | Revisa avisos, ajusta prioridades y cambia estados, sobre todo en PC |
| Administrador | Da de alta a trabajadores y gestores |

## Alcance
### MVP
Aviso ciudadano y de trabajador mediante formulario, acceso con cuenta, lista y
mapa de avisos, prioridad por reglas y un conjunto de datos abiertos en el mapa.

### Después
Chatbot que hace las preguntas del formulario (vía principal prevista para el
ciudadano), clasificación y agrupación con IA, propuestas de mejora, moderación
automática, informes, propuestas ciudadanas con apoyos, estadísticas por
barrio, más idiomas.

### Fuera
Conectores con ERP o Dynamics, plataforma compartida entre ayuntamientos.

## Requisitos funcionales (MVP)
| ID | El sistema debe permitir… |
|---|---|
| RF-01 | Enviar un aviso sin registro con categoría, descripción y ubicación (punto en el mapa o GPS) |
| RF-02 | Adjuntar opcionalmente una foto al aviso |
| RF-03 | Dejar opcionalmente un email y recibir en él la confirmación y los cambios de estado |
| RF-04 | Que el administrador dé de alta y de baja a trabajadores y gestores |
| RF-05 | Iniciar y cerrar sesión a trabajadores, gestores y administrador |
| RF-06 | Listar los avisos y filtrarlos por categoría, estado y fecha |
| RF-07 | Ver los avisos en un mapa con los barrios |
| RF-08 | Calcular la prioridad de cada aviso según la regla de abajo y mostrar por qué |
| RF-09 | Que el gestor cambie la prioridad a mano; su valor prevalece |
| RF-10 | Que el gestor cambie el estado de un aviso |
| RF-11 | Importar un conjunto de datos abiertos y verlo en el mapa, con su fuente y fecha |
| RF-12 | Que un trabajador envíe un aviso con campos adicionales |

### Estados de un aviso
Recibido → en revisión → aceptado → resuelto. Desde en revisión o aceptado
puede pasar a descartado.

### Regla de prioridad
Peso de la categoría × número de avisos parecidos. "Parecido": misma categoría,
a menos de 200 m y en los últimos 30 días, contando el propio aviso.

Los descartados no cuentan; los resueltos sí, porque indican que el problema se
repite. El propio aviso cuenta siempre. Un aviso resuelto o descartado no tiene
prioridad.

### Categorías y pesos (propuesta inicial, ajustable)
| Categoría | Peso |
|---|---|
| Seguridad | 3 |
| Accesibilidad | 3 |
| Calles y pavimento | 2 |
| Alumbrado | 2 |
| Limpieza y residuos | 2 |
| Ruido | 2 |
| Movilidad y tráfico | 2 |
| Zonas verdes y parques | 1 |
| Otros | 1 |

## Requisitos no funcionales
| ID | Requisito | Cómo se comprueba |
|---|---|---|
| RNF-01 | Arranca en local con Docker Compose, sin servicios de pago | Un solo comando en un equipo limpio |
| RNF-02 | Los formularios de aviso funcionan en móvil | Prueba a 375 px de ancho |
| RNF-03 | Textos preparados para traducir; solo castellano en el MVP | No hay textos fijos en los componentes |
| RNF-04 | Los avisos solo los ven gestores y administrador | Test de acceso sin permiso |
| RNF-05 | Contraseñas guardadas con hash adecuado | Revisión y test |
| RNF-06 | El envío anónimo tiene límite de frecuencia y validación | Test del límite |
| RNF-07 | Los datos de ejemplo se marcan como simulados en pantalla | Revisión visual |
| RNF-08 | Sin secretos en el repositorio | Escaneo antes de cada fusión |
| RNF-09 | Los formularios y el panel cumplen WCAG 2.1 AA en lo básico | Auditoría automática y teclado |
| RNF-10 | En local los correos no salen a internet: van a un buzón de pruebas | Ver el correo en el buzón |

## Privacidad y seguridad
- Datos personales del ciudadano: email opcional; no se piden nombre ni teléfono.
- La descripción, la foto y la ubicación también pueden contener datos
  personales. Solo las ven gestores y administrador.
- Durante el desarrollo no se usan datos de personas reales.
- Antes de un uso real haría falta revisar RGPD, plazos de conservación,
  accesibilidad y Esquema Nacional de Seguridad.

## Datos disponibles
- Avisos: ninguno real; se generan de ejemplo.
- Fuentes a explorar: INE, Open Data Euskadi, Open Data Bilbao y geoBilbao.
- Primeros datos: límites de barrios y ubicación de los sonómetros de Bilbao
  (GeoJSON, CC BY 3.0 ES, según
  <https://datos.gob.es/es/catalogo/l01480209-sonometros-de-la-red-de-bilbao-ubicacion>).
  Sin descargar ni verificar. No son mediciones de ruido.

## Preguntas abiertas
1. ¿Qué campos adicionales tiene el formulario del trabajador?
2. ¿Cuánto tiempo se conservan los avisos y los emails?
3. ¿Qué conjunto de datos con mediciones o estadísticas entra después?

## Ampliación del 2026-12-24

Pedido al revisar el panel:
| ID | Requisito |
|---|---|
| RF-13 | Avisar en el panel cuando haya 3 o más avisos abiertos de una misma categoría en los últimos 30 días |
| RF-14 | Inicio del panel con indicadores, alertas y últimos avisos |
| RF-15 | Ver en el mapa los avisos junto a los datos abiertos de ruido y tráfico de Bilbao, con fuente, licencia y hora |
| RF-18 | Estados de una alerta: nueva, vista, en actuación y cerrada |
| RF-19 | Estado de cada indicador: normal, atención o crítico |
| RF-16 | Acceso opcional del ciudadano, sin contraseña, para ver sus avisos (ADR 0013) |
| RF-17 | Página pública con las actuaciones que el gestor decide publicar (ADR 0012) |
| RF-20 | Evolución semanal y reparto por categoría y estado, comparados con el periodo anterior |
| RF-21 | Tiempos de revisión y resolución, y avisos abiertos sin cambios |
| RF-22 | Mapa de calor de avisos junto a ruido y tráfico |
| RF-23 | Informe del periodo: impresión y CSV sin datos personales |
| RNF-11 | Accesibilidad WCAG 2.2 AA en todas las pantallas, públicas y privadas |
| RNF-12 | El portal público se adapta a móvil, tableta y escritorio y se entiende sin instrucciones |
| RNF-13 | El color se configura por ayuntamiento (ADR 0010) |

Umbrales propuestos (atención / crítico): abiertos 20 / 40, nuevos en 7 días
10 / 25, sin revisar más de 7 días 1 / 5, alertas activas 1 / 3.

RNF-11 sustituye a RNF-09.

Fuera hasta el MVP 2: análisis de los avisos con IA.

Preguntas abiertas:
- ¿Las alertas deben agrupar por zona (por ejemplo, 200 m o barrio) y no por
  toda la ciudad?
- Datos del ciudadano: ¿cuánto tiempo se conserva su correo y cómo pide que se
  borre?
