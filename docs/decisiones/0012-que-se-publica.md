# 0012 — Qué se publica de un aviso

Estado: aceptada (2026-12-24)

## Contexto
El ciudadano debe saber qué se hace, pero la descripción, la foto, el email y el
punto exacto pueden identificar a personas.

## Decisión
Solo se publica lo que un gestor escribe (zona aproximada y texto), más la
categoría, el estado, la fecha de publicación y si es un ejemplo simulado. Es
voluntario aviso por aviso, solo desde "en revisión", y los descartados no se
ven. La consulta pública elige columna por columna y no devuelve identificadores.

## Alternativas
- Publicar el aviso con datos tachados: un olvido expone datos personales.
- Zona calculada redondeando coordenadas: sigue saliendo del punto exacto y no
  da un nombre legible.

## Consecuencias
Publicar es trabajo manual. El texto del gestor no se filtra: la pantalla le
pide que no incluya datos de personas.
