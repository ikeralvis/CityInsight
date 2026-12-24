# 0011 — Alertas calculadas, con su estado guardado como historial

Estado: propuesta (2026-12-24)

## Contexto
Una alerta sale de contar avisos, pero el personal necesita marcar qué hace con
ella.

## Decisión
La alerta se sigue calculando al consultar. Solo se guarda cada cambio de estado
(`alert_change`: categoría, estado, quién, cuándo); el estado actual es el
último. Al cerrar una alerta, solo los avisos posteriores pueden volver a
levantarla.

## Alternativas
- Tabla de alertas creadas al llegar cada aviso: hay que mantenerla
  sincronizada con los cambios de los avisos y con el paso del tiempo.
- Un solo campo de estado por categoría: se pierde quién hizo qué.

## Consecuencias
Una alerta seguida (vista o en actuación) permanece aunque bajen los avisos,
hasta que alguien la cierre. Si las alertas pasan a agrupar por zona, la clave
dejará de ser solo la categoría.
