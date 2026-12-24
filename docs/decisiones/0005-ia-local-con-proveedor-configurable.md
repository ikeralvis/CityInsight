# 0005 — IA local por defecto, proveedor configurable

- Estado: aceptada
- Fecha: 2026-12-24

## Contexto
La IA llega después del MVP. El desarrollo es local, sin presupuesto, en un
i7-12700H con 16 GB de RAM.

## Opciones
- Solo API de pago: mejor calidad, con coste y envío de datos a terceros.
- Solo modelo local: gratis y privado, con calidad y velocidad limitadas.
- Proveedor configurable: una interfaz común y un adaptador por proveedor.

## Decisión
Proveedor configurable, con Ollama local por defecto y la opción de usar una
API externa con clave propia.

## Consecuencias
La clave nunca va al repositorio ni llega al navegador. Con un proveedor
externo, los textos de los avisos salen del sistema y hay que advertirlo.
El modelo concreto se elegirá probando cuál funciona en ese equipo.
