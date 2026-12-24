// Replaces the simulated reports with a fresh set around Bilbao. Real ones are untouched.
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { and, eq } from 'drizzle-orm';
import { AppModule } from '../app.module.js';
import { DB, type Database } from '../db/db.module.js';
import { categories, reports, statusChanges } from '../db/schema.js';

type Status = 'received' | 'in_review' | 'accepted' | 'resolved';
// Invented complaints over real streets. They are always stored as simulated.
const DEMO: [slug: string, description: string, lat: number, lng: number, daysAgo: number, status?: Status][] = [
  ['lighting', 'Farola apagada junto al paso de peatones', 43.2627, -2.9353, 1],
  ['lighting', 'Dos farolas fundidas en la acera', 43.2631, -2.9349, 4, 'in_review'],
  ['lighting', 'Calle muy oscura por la noche', 43.2624, -2.9358, 9, 'accepted'],
  ['lighting', 'Luz que parpadea toda la noche', 43.2569, -2.9239, 15],
  ['noise', 'Ruido de obras fuera de horario', 43.2602, -2.9406, 1],
  ['noise', 'Música muy alta en una terraza', 43.2573, -2.9243, 2],
  ['noise', 'Camión de reparto con el motor encendido', 43.2596, -2.9251, 5, 'in_review'],
  ['noise', 'Maquinaria trabajando de madrugada', 43.2634, -2.9502, 8],
  ['noise', 'Gritos en la plaza hasta muy tarde', 43.2589, -2.9227, 11],
  ['traffic', 'Coches en doble fila a la hora del colegio', 43.2641, -2.9388, 2],
  ['traffic', 'Semáforo que apenas da tiempo a cruzar', 43.2622, -2.9471, 3, 'in_review'],
  ['traffic', 'Atasco diario en la rotonda', 43.2688, -2.9462, 7],
  ['cleaning', 'Contenedor desbordado', 43.2711, -2.9477, 3],
  ['cleaning', 'Bolsas de basura fuera del contenedor', 43.2555, -2.9251, 6],
  ['cleaning', 'Papeleras sin vaciar en el paseo', 43.2674, -2.9334, 10, 'resolved'],
  ['streets', 'Baldosas levantadas en la acera', 43.2569, -2.9236, 2],
  ['streets', 'Socavón junto al bordillo', 43.2611, -2.9512, 14, 'accepted'],
  ['accessibility', 'Rampa bloqueada por una valla', 43.2663, -2.9301, 12],
  ['accessibility', 'Ascensor público averiado', 43.2548, -2.9215, 4, 'in_review'],
  ['safety', 'Barandilla suelta en la pasarela', 43.2668, -2.9355, 5],
  ['green_areas', 'Banco roto en el parque', 43.2689, -2.9395, 35],
  ['green_areas', 'Ramas caídas sobre el camino', 43.2651, -2.9421, 18, 'resolved'],
];

const DAY = 24 * 60 * 60 * 1000;

// A year of already closed reports, so analytics has something to show. Being
// closed, they raise no alert; the recent ones do count for priority.
const HOTSPOTS: [lat: number, lng: number][] = [[43.2627, -2.9353], [43.2596, -2.9251], [43.2622, -2.9471], [43.2569, -2.9236], [43.2689, -2.9395], [43.2711, -2.9477]];
const OLD: [slug: string, description: string][] = [
  ['lighting', 'Farola sin luz'], ['noise', 'Ruido por la noche'], ['noise', 'Obras ruidosas'], ['traffic', 'Coches mal aparcados'],
  ['traffic', 'Cruce con mucho atasco'], ['cleaning', 'Contenedor lleno'], ['cleaning', 'Basura en la acera'], ['streets', 'Acera rota'],
  ['accessibility', 'Paso bloqueado'], ['safety', 'Valla suelta'], ['green_areas', 'Árbol sin podar'],
];

// Fixed seed: every run draws the same history.
let seed = 7;
const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const pick = <T>(list: T[]) => list[Math.floor(random() * list.length)]!;

/** The steps a report went through to reach its status, `after` days from its creation. */
function path(status: Status | 'discarded', createdDaysAgo: number) {
  const steps = { received: [], in_review: ['in_review'], accepted: ['in_review', 'accepted'], resolved: ['in_review', 'accepted', 'resolved'], discarded: ['in_review', 'discarded'] } as const;
  let from: Status | 'discarded' = 'received';
  let at = Date.now() - createdDaysAgo * DAY;
  return steps[status].map((to, i) => {
    at = Math.min(at + (0.3 + random() * [3, 5, 14][i]!) * DAY, Date.now() - (3 - i) * 60_000);
    const step = { fromStatus: from, toStatus: to, createdAt: new Date(at) };
    from = to;
    return step;
  });
}

const history = Array.from({ length: 52 }, (_, week) =>
  Array.from({ length: 2 + Math.floor(random() * 5) }, () => {
    const [slug, description] = pick(OLD);
    const [lat, lng] = pick(HOTSPOTS);
    const daysAgo = 6 + week * 7 + random() * 7;
    const status = random() < 0.88 ? ('resolved' as const) : ('discarded' as const);
    return { slug, description, lat: lat + (random() - 0.5) * 0.004, lng: lng + (random() - 0.5) * 0.005, daysAgo, status };
  }),
).flat();

const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error'] });
const db = app.get<Database>(DB);
const ids = new Map((await db.select().from(categories)).map((c) => [c.slug, c.id]));
await db.delete(reports).where(eq(reports.isSimulated, true));

const all = [
  ...history,
  ...DEMO.map(([slug, description, lat, lng, daysAgo, status = 'received']) => ({ slug, description, lat, lng, daysAgo, status })),
];
for (const { slug, description, lat, lng, daysAgo, status } of all) {
  const [row] = await db
    .insert(reports)
    .values({
      status,
      categoryId: ids.get(slug)!,
      description,
      location: { x: lng, y: lat },
      isSimulated: true,
      createdAt: new Date(Date.now() - daysAgo * DAY),
    })
    .returning({ id: reports.id });
  const steps = path(status, daysAgo);
  if (steps.length) await db.insert(statusChanges).values(steps.map((step) => ({ ...step, reportId: row!.id })));
}
// Some invented actions, so the public page has something to show. Marked as simulated there too.
const PUBLISHED: [description: string, zone: string, note: string][] = [
  ['Dos farolas fundidas en la acera', 'Indautxu', 'El equipo de alumbrado revisará las luminarias esta semana.'],
  ['Calle muy oscura por la noche', 'Abando', 'Se va a reforzar la iluminación del tramo.'],
  ['Semáforo que apenas da tiempo a cruzar', 'Basurto', 'Movilidad está revisando los tiempos del cruce.'],
  ['Ascensor público averiado', 'Santutxu', 'Avisada la empresa de mantenimiento.'],
  ['Papeleras sin vaciar en el paseo', 'Deusto', 'Se ha ajustado la frecuencia de recogida.'],
  ['Ramas caídas sobre el camino', 'Begoña', 'Camino despejado.'],
];
for (const [description, publicZone, publicNote] of PUBLISHED) {
  await db
    .update(reports)
    .set({ publicZone, publicNote, publishedAt: new Date() })
    .where(and(eq(reports.description, description), eq(reports.isSimulated, true)));
}
await app.close();
console.log(`${all.length} avisos simulados creados.`);
