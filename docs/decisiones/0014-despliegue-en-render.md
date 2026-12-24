# 0014 — Demo en Render con el plan gratuito

Estado: aceptada (2026-12-24)

## Contexto
Hace falta una demo accesible sin coste. La cuenta es gratuita.

## Decisión
La infraestructura se describe en `render.yaml`: la API y las dos webs como
servicios web Docker, y PostgreSQL gestionado, en Fráncfort. Render genera los
secretos.

## Alternativas
- Sitios estáticos: las webs se renderizan en el servidor y reenvían a la API.
- API como servicio privado: no existe en el plan gratuito.
- Crear los servicios a mano: no queda registrado y obliga a copiar secretos.

## Consecuencias
- La API es accesible desde internet; la protege su control de acceso.
- Los servicios se duermen a los 15 minutos; la primera visita tarda.
- La base gratuita caduca a los 30 días.
- No salen correos (SMTP bloqueado): no funcionan "Mis avisos" ni las
  invitaciones.
- Las fotos se pierden al redesplegar.
- Solo datos simulados: no es para avisos reales.
