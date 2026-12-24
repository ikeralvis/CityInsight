# 0001 — Empezar de cero

- Estado: aceptada
- Fecha: 2026-12-24

## Contexto
El prototipo es HTML, CSS y JavaScript estáticos con datos simulados, sin
servidor, base de datos, autenticación ni tests.

## Opciones
- Evolucionarlo: conserva lo visible, pero hay que separar estilos y lógica
  duplicados y añadir todo lo que falta.
- Empezar de cero: se reutilizan conceptos, flujos y diseño como referencia.

## Decisión
Empezar de cero en el mismo repositorio.

## Consecuencias
El historial se conserva y el prototipo queda en la etiqueta `prototipo-v0`.
Durante las fases de especificación no habrá nada ejecutable en la rama.
