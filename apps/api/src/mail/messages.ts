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
  received: (id: string, category: string) => ({
    subject: 'Hemos recibido tu aviso',
    text: `Tu aviso de la categoría "${category}" se ha recibido.\nReferencia: ${id}\n\nProyecto de demostración.`,
  }),
  statuses: {
    received: 'recibido',
    in_review: 'en revisión',
    accepted: 'aceptado',
    resolved: 'resuelto',
    discarded: 'descartado',
  } as Record<string, string>,
  statusChanged: (id: string, status: string) => ({
    subject: 'Tu aviso ha cambiado de estado',
    text: `Tu aviso con referencia ${id} está ahora "${status}".\n\nProyecto de demostración.`,
  }),
  accessLink: (link: string, minutes: number) => ({
    subject: 'Tu enlace para ver tus avisos',
    text: `Entra en este enlace para ver tus avisos (caduca en ${minutes} minutos y sirve una vez):\n${link}\n\nSi no lo has pedido, ignora este correo.\n\nProyecto de demostración.`,
  }),
  invite: (link: string, hours: number) => ({
    subject: 'Tu cuenta de CityInsight',
    text: `Elige tu contraseña en este enlace (caduca en ${hours} horas):\n${link}\n`,
  }),
};
