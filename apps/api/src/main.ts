import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { bootstrapDemo } from './demo/bootstrap.js';
import { configureApp } from './setup.js';

const app = await NestFactory.create<NestExpressApplication>(AppModule);
configureApp(app);
await app.init();
await bootstrapDemo(app);
await app.listen(process.env.PORT ?? 3001);
