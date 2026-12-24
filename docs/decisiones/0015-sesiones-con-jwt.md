# 0015 — Sesiones del panel con JWT y revocación en servidor

Estado: aceptada (2026-12-24)

## Contexto
Se pide que las peticiones del panel se validen con un JWT emitido por la API.

## Decisión
La API firma un JWT (HS256, 8 horas) y lo entrega en una cookie `HttpOnly`,
`SameSite=Lax` y `Secure`. En cada petición comprueba firma, algoritmo, emisor,
audiencia y caducidad, y además que la sesión siga en la tabla `session` y la
cuenta esté activa.

## Alternativas
- Token opaco (lo anterior): igual de seguro con una sola API; no era lo pedido.
- JWT sin consulta a la base: más rápido, pero cerrar sesión o desactivar una
  cuenta no surtiría efecto hasta que caducase.
- JWT en `localStorage`: cualquier script de la página podría robarlo.

## Consecuencias
- Hace falta `JWT_SECRET` (32 caracteres). Si falta, se genera al arrancar.
- Cambiar el secreto cierra todas las sesiones.
- El acceso de ciudadanos sigue con token opaco (ADR 0013).
