# Historias de usuario

Estado: **aprobado** (2026-12-24). Cubren el MVP de `requisitos.md`.

## Orden de construcción
| Entrega | Historias | Qué se puede enseñar |
|---|---|---|
| 1. Del aviso al gestor | HU-01, HU-06, HU-08 | Un ciudadano envía y el gestor lo ve |
| 2. Gestión | HU-05, HU-07, HU-09, HU-11 | Cuentas, mapa, estados y prioridad |
| 3. Completar el aviso | HU-02, HU-03, HU-04 | Foto, correo y trabajadores |
| 4. Datos abiertos | HU-12, HU-10 | Capa de datos y corrección de prioridad |

Cada entrega atraviesa web, API y base de datos. En la entrega 1 el primer
gestor se crea con un comando de instalación.

## Ciudadano

### HU-01 — Enviar un aviso
Como ciudadano, quiero enviar un aviso sin registrarme, para comunicar un
problema rápido desde el móvil.
Requisitos: RF-01, RNF-02, RNF-06
- Dado el formulario, cuando indico categoría, descripción y un punto en el
  mapa y lo envío, entonces se guarda como "recibido" y veo una confirmación.
- Dado que falta un campo obligatorio, cuando lo envío, entonces no se guarda y
  se indica cuál falta.
- Dado que no permito el GPS, entonces puedo marcar el punto a mano.
- Dado que he superado el límite de envíos, cuando envío otro, entonces se
  rechaza y se me pide esperar.

### HU-02 — Adjuntar una foto
Como ciudadano, quiero adjuntar una foto, para que se entienda el problema.
Requisitos: RF-02
- Dado un aviso, cuando adjunto una imagen válida, entonces el gestor la ve en
  el detalle.
- Dado un archivo que no es imagen o supera el tamaño máximo, entonces se
  rechaza con un mensaje.
- Dada una foto con ubicación u otros metadatos, entonces se eliminan al
  guardarla.

### HU-03 — Seguir mi aviso por correo
Como ciudadano, quiero dejar mi email, para saber qué pasa con mi aviso.
Requisitos: RF-03, RNF-10
- Dado un email válido, cuando envío el aviso, entonces recibo la confirmación.
- Dado un aviso con email, cuando cambia su estado, entonces recibo un correo
  con el estado nuevo.
- Dado un aviso sin email, entonces no se envía nada.

## Trabajador municipal

### HU-04 — Enviar un aviso como trabajador
Como trabajador, quiero un formulario con más datos, para informar mejor de lo
que veo en la calle.
Requisitos: RF-12
- Dado que he iniciado sesión, cuando abro el formulario, entonces veo además
  "urgencia observada" y "actuación ya realizada".
- Dado un aviso mío, entonces el gestor ve que lo envió un trabajador.
- Dado que no he iniciado sesión, entonces no veo ni puedo enviar esos campos.

## Cuentas

### HU-05 — Gestionar cuentas
Como administrador, quiero dar de alta y de baja cuentas, para controlar quién
accede.
Requisitos: RF-04, RNF-05
- Dado un email sin cuenta, cuando creo un trabajador o gestor, entonces puede
  iniciar sesión tras fijar su contraseña.
- Dada una cuenta dada de baja, entonces no puede entrar y sus sesiones dejan
  de valer.
- Dado un usuario que no es administrador, cuando intenta gestionar cuentas,
  entonces se le deniega.

### HU-06 — Iniciar sesión
Como personal municipal, quiero iniciar y cerrar sesión, para acceder a lo que
me corresponde.
Requisitos: RF-05, RNF-04, RNF-05
- Dadas credenciales correctas, entonces accedo según mi rol.
- Dadas credenciales incorrectas, entonces se rechaza sin revelar si el email
  existe.
- Dados varios intentos fallidos seguidos, entonces se bloquean temporalmente.
- Dado que no hay sesión o no tengo permiso, cuando pido los avisos, entonces
  la API los deniega.

## Gestor

### HU-07 — Ver los avisos en el mapa
Como gestor, quiero verlos en un mapa por barrios, para localizar
concentraciones.
Requisitos: RF-07
- Dados avisos guardados, entonces cada uno aparece en su punto.
- Cuando selecciono uno, entonces veo su detalle.

### HU-08 — Listar y filtrar avisos
Como gestor, quiero listar y filtrar avisos, para revisarlos.
Requisitos: RF-06, RNF-07
- Dados varios avisos, cuando filtro por categoría, estado o fechas, entonces
  solo veo los que cumplen todos los filtros.
- Dado un aviso de ejemplo, entonces aparece marcado como simulado.

### HU-09 — Ver la prioridad y su motivo
Como gestor, quiero una lista ordenada por prioridad y saber por qué, para
decidir qué atender.
Requisitos: RF-08
- Dados tres avisos de alumbrado (peso 2) a menos de 200 m en los últimos 30
  días, entonces cada uno tiene prioridad 6.
- Dado un aviso parecido de hace 31 días o a más de 200 m, entonces no cuenta.
- Cuando abro un aviso, entonces veo el peso y los avisos que han contado.

### HU-10 — Corregir la prioridad
Como gestor, quiero cambiar la prioridad, porque la regla no lo sabe todo.
Requisitos: RF-09
- Cuando fijo un valor, entonces prevalece aunque lleguen avisos nuevos.
- Cuando quito mi valor, entonces vuelve el calculado.

### HU-11 — Cambiar el estado
Como gestor, quiero cambiar el estado de un aviso, para reflejar su avance.
Requisitos: RF-10
- Dado un aviso "recibido", cuando lo paso a "en revisión", entonces queda
  registrado quién lo hizo y cuándo.
- Dado un aviso "recibido", cuando intento pasarlo a "resuelto", entonces se
  rechaza.

### HU-12 — Ver datos abiertos en el mapa
Como gestor, quiero superponer un conjunto de datos abiertos, para comparar los
avisos con el contexto.
Requisitos: RF-11
- Cuando ejecuto la importación, entonces los datos quedan disponibles como
  capa, con fuente, licencia y fecha.
- Cuando repito la importación, entonces no se duplican.
- Si la fuente falla, entonces se conservan los datos anteriores y se registra
  el error.

## Ampliación (aprobada: HU-13 y HU-14)

### HU-13 — Recibir alertas
Como gestor, quiero una alerta cuando se repiten avisos, para reaccionar.
Requisitos: RF-13
- Dados 3 avisos abiertos de una categoría en los últimos 30 días, entonces
  aparece su alerta.
- Dados 2, o avisos resueltos, descartados o más antiguos, entonces no cuentan.
- Dada una alerta con avisos simulados, entonces se indica cuántos lo son.

### HU-14 — Ver el estado de la ciudad
Como gestor, quiero un inicio con cifras y un mapa, para vigilar qué pasa.
Requisitos: RF-14, RF-15
- Cuando entro, entonces veo avisos abiertos, nuevos en 7 días y alertas.
- Cuando abro el mapa, entonces puedo activar avisos, ruido y tráfico.
- Si la fuente de datos falla, entonces veo los últimos datos y su hora.

### HU-17 — Seguir una alerta
Como gestor, quiero marcar qué se hace con una alerta, para no perderla.
Requisitos: RF-18
- Una alerta pasa de nueva a vista, en actuación o cerrada; no retrocede.
- Dada una alerta cerrada, entonces solo los avisos posteriores la levantan.

### HU-18 — Ver el estado de cada indicador
Como gestor, quiero saber si un indicador es normal o preocupante.
Requisitos: RF-19
- Cada indicador muestra normal, atención o crítico, con texto además de color.

### HU-16 — Saber qué se está haciendo
Como ciudadano, quiero ver las actuaciones en marcha.
Requisitos: RF-17
- Dado un aviso revisado, cuando el gestor publica zona y texto, entonces
  aparece en la página pública con categoría, estado y fecha.
- Nada de lo que escribió el ciudadano se publica.
- Dado un aviso sin revisar o descartado, entonces no aparece.
- Cuando el gestor lo retira, entonces deja de verse.

### HU-15 — Ver mis avisos
Como ciudadano, quiero ver mis avisos y su estado.
Requisitos: RF-16
- Dado un correo con avisos, cuando pide acceso, entonces recibe un enlace que
  caduca en 30 minutos y sirve una vez.
- Dado un correo sin avisos, entonces no se envía nada y la respuesta es igual.
- Solo ve los avisos de su correo, sin saber quién del personal los cambió.

### HU-19 — Ver la evolución
Como gestor, quiero ver los avisos recibidos y resueltos por semana, para saber
si mejoramos.
Requisitos: RF-20
- Cada cifra del periodo se compara con el periodo anterior de igual duración.

### HU-20 — Ver el reparto
Como gestor, quiero ver los avisos por categoría y estado, para ver dónde se
acumulan.
Requisitos: RF-20

### HU-21 — Ver tiempos y avisos parados
Como gestor, quiero saber cuánto tardamos y qué lleva más tiempo sin moverse.
Requisitos: RF-21
- El tiempo hasta revisar y hasta resolver es la mediana, en días.
- La lista muestra los avisos abiertos con más días sin cambios.

### HU-22 — Ver zonas calientes
Como gestor, quiero un mapa de calor junto al ruido y el tráfico.
Requisitos: RF-22
- Los avisos del periodo se agrupan en celdas de unos 200 m, sin los descartados.

### HU-23 — Llevarme un informe
Como gestor, quiero imprimir el periodo o descargarlo en CSV.
Requisitos: RF-23
- El CSV no incluye descripciones, fotos ni correos.

## Origen
No venían de la entrevista y se aprobaron con las historias: campos del
trabajador (HU-04), borrar metadatos de las fotos (HU-02), bloqueo por intentos
fallidos (HU-06) y registro de cambios de estado (HU-11).
