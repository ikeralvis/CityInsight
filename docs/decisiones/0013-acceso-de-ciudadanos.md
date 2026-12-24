# 0013 — El ciudadano entra con un enlace enviado a su correo

Estado: aceptada (2026-12-24)

## Contexto
El ciudadano quiere ver sus avisos. Los avisos se envían sin cuenta y, si la
persona quiere, con un correo.

## Decisión
No hay registro ni contraseña. El correo del aviso es la identidad: se pide un
enlace, caduca en 30 minutos, sirve una vez y abre una sesión de 24 horas. Se
guardan solo el correo y las huellas (SHA-256) del enlace y la sesión.

- Solo se envía a correos que tienen algún aviso, y la respuesta es siempre la
  misma, para no revelar cuáles existen.
- El enlace lleva el token tras `#`, así no llega a los registros del servidor,
  y hay que pulsar un botón: los filtros de correo que abren enlaces no lo
  gastan.
- Las sesiones de ciudadano van en tablas y cookie distintas de las del
  personal. La web pública solo reenvía su propia cookie.

## Alternativas
- Contraseña: más datos que proteger y que recuperar.
- Proveedor externo (Google, etc.): dependencia y datos en terceros.
- Consultar por referencia del aviso: hay que guardarla, y quien la tenga ve el
  aviso.

## Consecuencias
Quien tenga acceso al correo ve los avisos. Los avisos sin correo no se pueden
consultar. Falta que la persona pueda borrar sus datos y fijar cuánto se
conservan.
