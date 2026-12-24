# 0010 — Design system propio con Tailwind

Estado: propuesta (2026-12-24)

## Contexto
El backoffice necesita pantallas coherentes y reutilizables, de aspecto
corporativo y adaptables al color de cada ayuntamiento.

## Decisión
- Tailwind CSS 4, con los tokens en `packages/ui/src/theme.css`.
- Componentes propios en `packages/ui`, al estilo de shadcn/ui (código en el
  repo, variantes con `class-variance-authority`). Radix solo para pestañas y
  menús, que son difíciles de hacer accesibles a mano. No se ha usado la
  herramienta de shadcn: están escritos a mano.
- Cada municipio define un color (`BRAND_COLOR`); el resto se deriva. Si no
  alcanza un contraste de 4,5:1 con el blanco, se usa el azul por defecto.
- La guía viva está en `/styleguide` (solo enlazada para administradores). Sus
  textos de ejemplo no se traducen (excepción a RNF-03).
- Espaciado: 6 etiqueta-campo, 8 botones, 12 filtros, 20 formularios, 24
  bloques, 40 px margen de página.

## Alternativas
- HeroUI: buen aspecto desde el principio, pero más difícil de salirse de él y
  otra dependencia grande.
- CSS propio sin Tailwind: sin dependencias, pero más lento de mantener.

## Consecuencias
El portal público sigue sin estilos hasta que se decida vestirlo; puede usar los
mismos tokens y componentes.
