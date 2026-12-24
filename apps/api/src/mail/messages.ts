import type { Content } from './template.js';

// Spanish only for now; a second language is another object like this one (RNF-03).
export const es = {
  categories: {
    safety: 'Seguridad',
    accessibility: 'Accesibilidad',
    streets: 'Calles y pavimento',
    lighting: 'Alumbrado',
    cleaning: 'Limpieza y residuos',
    noise: 'Ruido',
    traffic: 'Movilidad y tráfico',
    green_areas: 'Zonas verdes y parques',
    other: 'Otros',
  } as Record<string, string>,
  // The description is left out on purpose: anyone can type any address in the form.
  received: (id: string, category: string, url: string): Content => ({
    subject: 'Hemos recibido tu aviso',
    title: 'Hemos recibido tu aviso',
    paragraphs: [`Tu aviso de la categoría "${category}" ya está registrado. El personal municipal lo revisará.`, `Referencia: ${id}`],
    button: { label: 'Ver mis avisos', url },
  }),
  statuses: {
    received: 'recibido',
    in_review: 'en revisión',
    accepted: 'aceptado',
    resolved: 'resuelto',
    discarded: 'descartado',
  } as Record<string, string>,
  statusChanged: (id: string, status: string, url: string): Content => ({
    subject: 'Tu aviso ha cambiado de estado',
    title: `Tu aviso está ahora "${status}"`,
    paragraphs: [`Referencia: ${id}`],
    button: { label: 'Ver el detalle', url },
  }),
  accessLink: (url: string, minutes: number): Content => ({
    subject: 'Tu enlace para ver tus avisos',
    title: 'Entra a ver tus avisos',
    paragraphs: [`El enlace caduca en ${minutes} minutos y sirve una sola vez.`, 'Si no lo has pedido, ignora este correo.'],
    button: { label: 'Ver mis avisos', url },
  }),
  invite: (url: string, hours: number): Content => ({
    subject: 'Tu cuenta de CityInsight',
    title: 'Elige tu contraseña',
    paragraphs: [`Se ha creado una cuenta del panel para ti. El enlace caduca en ${hours} horas.`],
    button: { label: 'Elegir contraseña', url },
  }),
};
