# Seguridad y relación con ISO 27001 e ISO 9001

**CityInsight no está certificado ni puede darse por conforme.** Las dos normas
certifican a una organización y sus procesos (auditoría externa), no un código.
Esto recoge qué controles técnicos existen y qué falta.

## ISO/IEC 27001:2022, controles del anexo A que tocan a la aplicación

| Control | Qué hay | Qué falta |
| --- | --- | --- |
| A.5.15, A.8.3 Control de acceso | Todo denegado salvo permiso; roles | Revisión periódica de cuentas |
| A.8.5 Autenticación segura | Argon2id (19 MiB, 2 pasadas), 12 caracteres y lista de contraseñas obvias, bloqueo a los 5 fallos, límite por IP, JWT de 8 h | Segundo factor; comprobar contra listas de filtraciones |
| A.8.15 Registro | Entradas y rechazos de acceso, sin emails | Guardar, proteger y revisar los registros; auditoría de cambios de cuentas |
| A.8.24 Criptografía | HTTPS en la nube; tokens guardados como hash | Cifrado y rotación de claves documentados |
| A.8.26, A.8.28 Desarrollo seguro | Validación con zod, consultas parametrizadas, cabeceras (CSP, HSTS) | CSP sin `unsafe-inline`; análisis de dependencias en CI |
| A.8.13 Copias de seguridad | Nada | Copias y prueba de restauración |
| A.5.34 Datos personales | Email opcional, no se publica | Borrado, plazos de conservación, registro de tratamiento (RGPD) |
| A.5.24 Incidentes | Nada | Procedimiento y responsables |
| A.5.19 Proveedores | Nada | Evaluar Render y OpenStreetMap |

## ISO 9001:2015

| Apartado | Qué hay | Qué falta |
| --- | --- | --- |
| 8.2 Requisitos | Requisitos e historias con ID y criterios | Aprobación registrada de cada cambio |
| 8.3 Diseño y desarrollo | ADR, pruebas por historia | Pruebas de extremo a extremo en CI |
| 8.7 Salidas no conformes | Nada | Registro de defectos y su cierre |
| 9 Evaluación | Nada | Indicadores del proceso y revisiones |
| 10 Mejora | Nada | Acciones correctivas |

## Límites conocidos
- El límite por IP se puede falsear sin un proxy que reescriba la cabecera
  (en Render lo da Cloudflare).
- En la demo, la API es accesible desde internet.
- No se ha hecho un test de intrusión.

## Revisión del código (2026-12-24)
Revisión enfocada, leyendo el código. No es un test de intrusión ni se ha
probado nada contra la demo. `pnpm audit --prod`: sin vulnerabilidades conocidas.

### Corregido
| Gravedad | Problema | Arreglo |
| --- | --- | --- |
| Media | Sin sesión, una foto de pocos KB y enorme en píxeles podía agotar la memoria de la API | Máximo 50 megapíxeles |
| Baja | Se admitían contraseñas como `password1234` | 12 caracteres y lista de obvias |
| Baja | Otra web del mismo sitio podía enviar acciones con la sesión del panel | El panel rechaza escrituras de otro origen |

Las contraseñas ya creadas siguen valiendo: la regla se aplica al elegir una.

### Pendiente, por decidir
- **Sin segundo factor** para el personal.
- **Emails de ciudadanos y fotos sin cifrar** en la aplicación. El cifrado en
  disco depende del proveedor; no lo hemos comprobado.
- **Bloqueo abusable:** quien sepa un email del personal puede bloquearlo 15
  minutos fallando 5 veces.
- **La API usa el usuario dueño de la base de datos**, que puede cambiar el esquema.
- **La API de la demo es accesible desde internet**, aunque exige sesión en lo privado.

