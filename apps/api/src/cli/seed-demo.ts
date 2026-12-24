// Replaces the simulated reports with a fresh set around Bilbao. Real ones are untouched.
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { and, eq } from 'drizzle-orm';
import { AppModule } from '../app.module.js';
import { DB, type Database } from '../db/db.module.js';
import { categories, reports } from '../db/schema.js';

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

const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error'] });
const db = app.get<Database>(DB);
const ids = new Map((await db.select().from(categories)).map((c) => [c.slug, c.id]));
await db.delete(reports).where(eq(reports.isSimulated, true));
await db.insert(reports).values(
  DEMO.map(([slug, description, lat, lng, daysAgo, status = 'received']) => ({
    status,
    categoryId: ids.get(slug)!,
    description,
    location: { x: lng, y: lat },
    isSimulated: true,
    createdAt: new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000),
  })),
);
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
console.log(`${DEMO.length} avisos simulados creados.`);
