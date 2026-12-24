// Usage: node dist/cli/create-user.js <email> <worker|manager|admin>
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { loginSchema, type Role } from '@cityinsight/shared';
import { randomBytes } from 'node:crypto';
import { AppModule } from '../app.module.js';
import { AuthService } from '../auth/auth.service.js';

const [email, role] = process.argv.slice(2);
const parsed = loginSchema.shape.email.safeParse(email);
if (!parsed.success || !['worker', 'manager', 'admin'].includes(role ?? '')) {
  console.error('Uso: create-user <email> <worker|manager|admin>');
  process.exit(1);
}

const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error'] });
const password = randomBytes(12).toString('base64url');
await app.get(AuthService).saveUser(parsed.data, role as Role, password);
await app.close();
console.log(`Cuenta lista: ${parsed.data} (${role})`);
console.log(`Contraseña (solo se muestra ahora): ${password}`);
