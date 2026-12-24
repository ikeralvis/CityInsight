// Replaces the simulated reports with a fresh set. Real ones are untouched.
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module.js';
import { DB, type Database } from '../db/db.module.js';
import { seedDemo } from '../demo/seed.js';

const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error'] });
const count = await seedDemo(app.get<Database>(DB));
await app.close();
console.log(`${count} avisos simulados creados.`);
