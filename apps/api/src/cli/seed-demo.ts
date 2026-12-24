// Replaces the simulated reports with a fresh set around Bilbao. Real ones are untouched.
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { eq } from 'drizzle-orm';
import { AppModule } from '../app.module.js';
import { DB, type Database } from '../db/db.module.js';
import { categories, reports } from '../db/schema.js';

const DEMO: [slug: string, description: string, lat: number, lng: number, daysAgo: number][] = [
  ['lighting', 'Farola apagada junto al paso de peatones', 43.2627, -2.9353, 1],
  ['lighting', 'Dos farolas fundidas en la acera', 43.2631, -2.9349, 4],
  ['lighting', 'Calle muy oscura por la noche', 43.2624, -2.9358, 9],
  ['streets', 'Baldosas levantadas en la acera', 43.2569, -2.9236, 2],
  ['cleaning', 'Contenedor desbordado', 43.2711, -2.9477, 3],
  ['noise', 'Ruido de obras fuera de horario', 43.2602, -2.9406, 6],
  ['accessibility', 'Rampa bloqueada por una valla', 43.2663, -2.9301, 12],
  ['green_areas', 'Banco roto en el parque', 43.2689, -2.9395, 35],
];

const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error'] });
const db = app.get<Database>(DB);
const ids = new Map((await db.select().from(categories)).map((c) => [c.slug, c.id]));
await db.delete(reports).where(eq(reports.isSimulated, true));
await db.insert(reports).values(
  DEMO.map(([slug, description, lat, lng, daysAgo]) => ({
    categoryId: ids.get(slug)!,
    description,
    location: { x: lng, y: lat },
    isSimulated: true,
    createdAt: new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000),
  })),
);
await app.close();
console.log(`${DEMO.length} avisos simulados creados.`);
